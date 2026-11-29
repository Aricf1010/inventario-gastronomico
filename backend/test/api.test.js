// Pruebas de la API con una base de datos en memoria. Se ejecutan con: npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { crearApp } = require('../src/app');

let servidor;
let base;
const inventario = { 'X-Usuario': 'Responsable de inventario', 'X-Rol': 'inventario' };
const cocina = { 'X-Usuario': 'Jefe de cocina', 'X-Rol': 'cocina' };

async function pedir(metodo, ruta, cuerpo, encabezados = {}) {
  const respuesta = await fetch(base + ruta, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...encabezados },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)
  });
  return { estado: respuesta.status, datos: await respuesta.json() };
}

before(async () => {
  const app = crearApp({ rutaBD: ':memory:', conDatosDemo: false });
  await new Promise((listo) => { servidor = app.listen(0, listo); });
  base = `http://127.0.0.1:${servidor.address().port}/api`;
});

after(() => servidor.close());

test('RF01 registra un insumo y rechaza el código duplicado', async () => {
  const creado = await pedir('POST', '/insumos', { codigo: 'har-001', nombre: 'Harina de trigo', unidad_base: 'g', minimo: 1000 }, inventario);
  assert.equal(creado.estado, 201);
  assert.equal(creado.datos.codigo, 'HAR-001');
  const repetido = await pedir('POST', '/insumos', { codigo: 'HAR-001', nombre: 'Otra harina', unidad_base: 'g' }, inventario);
  assert.equal(repetido.estado, 409);
});

test('RF01 exige una unidad base válida', async () => {
  const r = await pedir('POST', '/insumos', { codigo: 'XXX-001', nombre: 'Sin unidad', unidad_base: 'kg' }, inventario);
  assert.equal(r.estado, 400);
  assert.equal(r.datos.detalles[0].campo, 'unidad_base');
});

test('RF08 rechaza la escritura sin sesión y con un rol sin permiso', async () => {
  const sinSesion = await pedir('POST', '/insumos', { codigo: 'ABC-001', nombre: 'Prueba', unidad_base: 'g' });
  assert.equal(sinSesion.estado, 401);
  const sinPermiso = await pedir('POST', '/movimientos', { insumo_id: 1, tipo: 'ajuste', cantidad: -20, motivo: 'Conteo físico' }, cocina);
  assert.equal(sinPermiso.estado, 403);
});

test('RF02 valora las entradas por promedio ponderado', async () => {
  const primera = await pedir('POST', '/movimientos', { insumo_id: 1, tipo: 'entrada', cantidad: 2000, valor: 10000 }, inventario);
  assert.equal(primera.estado, 201);
  const segunda = await pedir('POST', '/movimientos', { insumo_id: 1, tipo: 'entrada', cantidad: 1000, valor: 8000 }, inventario);
  assert.equal(segunda.datos.insumo.saldo, 3000);
  assert.equal(segunda.datos.insumo.costo_unitario, 6);
});

test('RF02 rechaza cantidades no positivas en una entrada', async () => {
  const r = await pedir('POST', '/movimientos', { insumo_id: 1, tipo: 'entrada', cantidad: -5, valor: 100 }, inventario);
  assert.equal(r.estado, 400);
});

test('RF03 y RF07 crea una receta y calcula su costo por porción', async () => {
  const mala = await pedir('POST', '/recetas', { nombre: 'Masa base', porciones: 0, ingredientes: [{ insumo_id: 99, cantidad: 300 }] }, cocina);
  assert.equal(mala.estado, 400);
  const receta = await pedir('POST', '/recetas', { nombre: 'Masa base', porciones: 6, ingredientes: [{ insumo_id: 1, cantidad: 300 }] }, cocina);
  assert.equal(receta.estado, 201);
  assert.equal(receta.datos.costo_total, 1800);
  assert.equal(receta.datos.costo_por_porcion, 300);
});

test('RF04 descuenta los ingredientes y no registra dos veces la misma preparación', async () => {
  const primera = await pedir('POST', '/preparaciones', { receta_id: 1, veces: 1, clave: 'prep-prueba-0001' }, cocina);
  assert.equal(primera.estado, 201);
  const repetida = await pedir('POST', '/preparaciones', { receta_id: 1, veces: 1, clave: 'prep-prueba-0001' }, cocina);
  assert.equal(repetida.estado, 409);
  const historial = await pedir('GET', '/insumos/1/movimientos');
  assert.equal(historial.datos.insumo.saldo, 2700);
});

test('RF04 no descuenta nada si falta algún ingrediente', async () => {
  const r = await pedir('POST', '/preparaciones', { receta_id: 1, veces: 50, clave: 'prep-prueba-0002' }, cocina);
  assert.equal(r.estado, 409);
  const historial = await pedir('GET', '/insumos/1/movimientos');
  assert.equal(historial.datos.insumo.saldo, 2700);
});

test('RF05 exige motivo en el ajuste e impide el saldo negativo', async () => {
  const sinMotivo = await pedir('POST', '/movimientos', { insumo_id: 1, tipo: 'ajuste', cantidad: -20 }, inventario);
  assert.equal(sinMotivo.estado, 400);
  const ajuste = await pedir('POST', '/movimientos', { insumo_id: 1, tipo: 'ajuste', cantidad: -20, motivo: 'Conteo físico del cierre' }, inventario);
  assert.equal(ajuste.datos.insumo.saldo, 2680);
  const negativo = await pedir('POST', '/movimientos', { insumo_id: 1, tipo: 'ajuste', cantidad: -9999, motivo: 'Prueba de saldo negativo' }, inventario);
  assert.equal(negativo.estado, 409);
});

test('RF06 el historial explica el saldo', async () => {
  const { datos } = await pedir('GET', '/insumos/1/movimientos');
  assert.deepEqual(datos.movimientos.map((m) => m.tipo), ['ajuste', 'consumo', 'entrada', 'entrada']);
  assert.equal(datos.movimientos[0].saldo_despues, 2680);
});

test('RF10 marca los insumos por debajo del mínimo', async () => {
  await pedir('POST', '/insumos', { codigo: 'MAN-001', nombre: 'Mantequilla', unidad_base: 'g', minimo: 300 }, inventario);
  const { datos } = await pedir('GET', '/alertas');
  assert.deepEqual(datos.map((i) => i.codigo), ['MAN-001']);
});

test('Responde 400 a un identificador inválido y 404 a una ruta o un recurso que no existe', async () => {
  assert.equal((await pedir('GET', '/insumos/abc/movimientos')).estado, 400);
  assert.equal((await pedir('GET', '/insumos/999/movimientos')).estado, 404);
  assert.equal((await pedir('GET', '/no-existe')).estado, 404);
});
