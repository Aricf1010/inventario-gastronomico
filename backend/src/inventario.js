// Reglas del inventario: saldos, valoración por promedio ponderado y costo de recetas.
const { enTransaccion } = require('./bd');
const { solicitudInvalida, noEncontrado, conflicto } = require('./intermedios/errores');

const UNIDADES = ['g', 'ml', 'und'];
const redondear = (n, decimales = 2) => Math.round(n * 10 ** decimales) / 10 ** decimales;
const esNumero = (v) => typeof v === 'number' && Number.isFinite(v);
const texto = (v) => (typeof v === 'string' ? v.trim() : '');

function crearServicio(bd) {
  const buscarInsumo = (id) => {
    const insumo = bd.prepare('SELECT * FROM insumos WHERE id = ?').get(id);
    if (!insumo) throw noEncontrado('El insumo');
    return insumo;
  };

  function listarInsumos() {
    return bd.prepare('SELECT *, saldo < minimo AS bajo_minimo FROM insumos ORDER BY nombre').all()
      .map((i) => ({ ...i, bajo_minimo: Boolean(i.bajo_minimo) }));
  }

  // RF01: código único y unidad base obligatoria.
  function crearInsumo(datos) {
    const errores = [];
    const codigo = texto(datos.codigo).toUpperCase();
    const nombre = texto(datos.nombre);
    const minimo = datos.minimo === undefined ? 0 : datos.minimo;
    if (!/^[A-Z0-9-]{3,20}$/.test(codigo)) errores.push({ campo: 'codigo', mensaje: 'Use de 3 a 20 letras, números o guiones' });
    if (nombre.length < 2 || nombre.length > 80) errores.push({ campo: 'nombre', mensaje: 'Escriba un nombre de 2 a 80 caracteres' });
    if (!UNIDADES.includes(datos.unidad_base)) errores.push({ campo: 'unidad_base', mensaje: 'Elija g, ml o und' });
    if (!esNumero(minimo) || minimo < 0) errores.push({ campo: 'minimo', mensaje: 'Debe ser un número mayor o igual a cero' });
    if (errores.length) throw solicitudInvalida(errores);
    if (bd.prepare('SELECT 1 FROM insumos WHERE codigo = ?').get(codigo)) {
      throw conflicto(`Ya existe un insumo con el código ${codigo}`);
    }
    const id = bd.prepare('INSERT INTO insumos (codigo, nombre, unidad_base, minimo) VALUES (?, ?, ?, ?)')
      .run(codigo, nombre, datos.unidad_base, minimo).lastInsertRowid;
    return buscarInsumo(Number(id));
  }

  // RF06: el saldo se explica con sus entradas, consumos y ajustes.
  function historial(insumoId) {
    const insumo = buscarInsumo(insumoId);
    const movimientos = bd.prepare('SELECT * FROM movimientos WHERE insumo_id = ? ORDER BY id DESC').all(insumoId);
    return { insumo, movimientos };
  }

  // RF02 y RF05: entradas con valor de compra y ajustes con motivo.
  function registrarMovimiento(datos, sesion) {
    const errores = [];
    const tipo = datos.tipo;
    if (!['entrada', 'ajuste'].includes(tipo)) errores.push({ campo: 'tipo', mensaje: 'Use entrada o ajuste' });
    if (!Number.isInteger(datos.insumo_id) || datos.insumo_id < 1) errores.push({ campo: 'insumo_id', mensaje: 'Indique un insumo' });
    if (!esNumero(datos.cantidad) || datos.cantidad === 0) errores.push({ campo: 'cantidad', mensaje: 'Indique una cantidad distinta de cero' });
    if (tipo === 'entrada') {
      if (esNumero(datos.cantidad) && datos.cantidad < 0) errores.push({ campo: 'cantidad', mensaje: 'En una entrada la cantidad es positiva' });
      if (!esNumero(datos.valor) || datos.valor < 0) errores.push({ campo: 'valor', mensaje: 'Indique el valor de compra' });
    }
    const motivo = texto(datos.motivo);
    if (tipo === 'ajuste' && motivo.length < 5) errores.push({ campo: 'motivo', mensaje: 'Explique el motivo del ajuste' });
    if (errores.length) throw solicitudInvalida(errores);

    return enTransaccion(bd, () => {
      const insumo = buscarInsumo(datos.insumo_id);
      const saldoNuevo = redondear(insumo.saldo + datos.cantidad, 3);
      if (saldoNuevo < 0) {
        throw conflicto(`El ajuste dejaría el saldo de ${insumo.nombre} en negativo`, [{ campo: 'cantidad', mensaje: `Saldo actual: ${insumo.saldo} ${insumo.unidad_base}` }]);
      }
      let costo = insumo.costo_unitario;
      let valor = 0;
      if (tipo === 'entrada') {
        // Promedio ponderado móvil: (valor previo + valor de la entrada) / (cantidad previa + cantidad recibida).
        valor = datos.valor;
        costo = redondear((insumo.saldo * insumo.costo_unitario + valor) / saldoNuevo, 4);
      }
      bd.prepare('UPDATE insumos SET saldo = ?, costo_unitario = ? WHERE id = ?').run(saldoNuevo, costo, insumo.id);
      const id = bd.prepare(`INSERT INTO movimientos (insumo_id, tipo, cantidad, valor, saldo_despues, motivo, fecha, responsable)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(insumo.id, tipo, datos.cantidad, valor, saldoNuevo, motivo || null, new Date().toISOString(), sesion.usuario).lastInsertRowid;
      return { movimiento: bd.prepare('SELECT * FROM movimientos WHERE id = ?').get(Number(id)), insumo: buscarInsumo(insumo.id) };
    });
  }

  function ingredientesDe(recetaId) {
    return bd.prepare(`SELECT ri.insumo_id, ri.cantidad, i.codigo, i.nombre, i.unidad_base, i.saldo, i.costo_unitario
      FROM receta_ingredientes ri JOIN insumos i ON i.id = ri.insumo_id WHERE ri.receta_id = ? ORDER BY i.nombre`).all(recetaId);
  }

  // RF07: costo de ingredientes por receta y por porción.
  function costear(receta) {
    const ingredientes = ingredientesDe(receta.id).map((ing) => ({ ...ing, costo: redondear(ing.cantidad * ing.costo_unitario) }));
    const costoTotal = redondear(ingredientes.reduce((suma, ing) => suma + ing.costo, 0));
    return {
      ...receta,
      ingredientes,
      costo_total: costoTotal,
      costo_por_porcion: redondear(costoTotal / receta.porciones),
      regla: 'Promedio ponderado móvil de las entradas',
      calculado_en: new Date().toISOString()
    };
  }

  const buscarReceta = (id) => {
    const receta = bd.prepare('SELECT * FROM recetas WHERE id = ?').get(id);
    if (!receta) throw noEncontrado('La receta');
    return receta;
  };

  const listarRecetas = () => bd.prepare('SELECT * FROM recetas ORDER BY nombre').all().map(costear);
  const obtenerReceta = (id) => costear(buscarReceta(id));

  // RF03: ingredientes existentes, cantidades positivas y rendimiento mayor que cero.
  function crearReceta(datos) {
    const errores = [];
    const nombre = texto(datos.nombre);
    if (nombre.length < 3 || nombre.length > 80) errores.push({ campo: 'nombre', mensaje: 'Escriba un nombre de 3 a 80 caracteres' });
    if (!esNumero(datos.porciones) || datos.porciones <= 0) errores.push({ campo: 'porciones', mensaje: 'El rendimiento debe ser mayor que cero' });
    const ingredientes = Array.isArray(datos.ingredientes) ? datos.ingredientes : [];
    if (!ingredientes.length) errores.push({ campo: 'ingredientes', mensaje: 'Agregue al menos un ingrediente' });
    const vistos = new Set();
    ingredientes.forEach((ing, n) => {
      if (!Number.isInteger(ing.insumo_id) || !bd.prepare('SELECT 1 FROM insumos WHERE id = ?').get(ing.insumo_id)) {
        errores.push({ campo: `ingredientes[${n}].insumo_id`, mensaje: 'El insumo no existe' });
      } else if (vistos.has(ing.insumo_id)) {
        errores.push({ campo: `ingredientes[${n}].insumo_id`, mensaje: 'El insumo está repetido' });
      }
      vistos.add(ing.insumo_id);
      if (!esNumero(ing.cantidad) || ing.cantidad <= 0) errores.push({ campo: `ingredientes[${n}].cantidad`, mensaje: 'La cantidad debe ser positiva' });
    });
    if (errores.length) throw solicitudInvalida(errores);
    if (bd.prepare('SELECT 1 FROM recetas WHERE nombre = ?').get(nombre)) throw conflicto(`Ya existe una receta llamada ${nombre}`);

    return enTransaccion(bd, () => {
      const id = Number(bd.prepare('INSERT INTO recetas (nombre, porciones) VALUES (?, ?)').run(nombre, datos.porciones).lastInsertRowid);
      const insertar = bd.prepare('INSERT INTO receta_ingredientes (receta_id, insumo_id, cantidad) VALUES (?, ?, ?)');
      for (const ing of ingredientes) insertar.run(id, ing.insumo_id, ing.cantidad);
      return obtenerReceta(id);
    });
  }

  // RF04: se validan todos los ingredientes antes de descontar y una misma preparación no se registra dos veces.
  function registrarPreparacion(datos, sesion) {
    const errores = [];
    const veces = datos.veces === undefined ? 1 : datos.veces;
    const clave = texto(datos.clave);
    if (!Number.isInteger(datos.receta_id) || datos.receta_id < 1) errores.push({ campo: 'receta_id', mensaje: 'Indique una receta' });
    if (!esNumero(veces) || veces <= 0) errores.push({ campo: 'veces', mensaje: 'Indique cuántas veces se preparó' });
    if (clave.length < 8 || clave.length > 64) errores.push({ campo: 'clave', mensaje: 'Envíe una clave única de 8 a 64 caracteres' });
    if (errores.length) throw solicitudInvalida(errores);

    return enTransaccion(bd, () => {
      if (bd.prepare('SELECT 1 FROM preparaciones WHERE clave = ?').get(clave)) {
        throw conflicto('Esta preparación ya fue registrada');
      }
      const receta = obtenerReceta(datos.receta_id);
      const faltantes = receta.ingredientes
        .filter((ing) => ing.saldo < ing.cantidad * veces)
        .map((ing) => ({ campo: ing.codigo, mensaje: `${ing.nombre}: se necesitan ${redondear(ing.cantidad * veces, 3)} ${ing.unidad_base} y hay ${ing.saldo}` }));
      if (faltantes.length) throw conflicto('No hay existencias suficientes para preparar la receta', faltantes);

      const fecha = new Date().toISOString();
      const costoTotal = redondear(receta.costo_total * veces);
      const preparacionId = Number(bd.prepare('INSERT INTO preparaciones (receta_id, veces, clave, costo_total, fecha, responsable) VALUES (?, ?, ?, ?, ?, ?)')
        .run(receta.id, veces, clave, costoTotal, fecha, sesion.usuario).lastInsertRowid);
      const descontar = bd.prepare('UPDATE insumos SET saldo = ? WHERE id = ?');
      const registrar = bd.prepare(`INSERT INTO movimientos (insumo_id, tipo, cantidad, valor, saldo_despues, preparacion_id, fecha, responsable)
        VALUES (?, 'consumo', ?, ?, ?, ?, ?, ?)`);
      for (const ing of receta.ingredientes) {
        const consumo = redondear(ing.cantidad * veces, 3);
        const saldoNuevo = redondear(ing.saldo - consumo, 3);
        descontar.run(saldoNuevo, ing.insumo_id);
        registrar.run(ing.insumo_id, -consumo, redondear(consumo * ing.costo_unitario), saldoNuevo, preparacionId, fecha, sesion.usuario);
      }
      return {
        id: preparacionId, receta: receta.nombre, veces, costo_total: costoTotal,
        costo_por_porcion: receta.costo_por_porcion, fecha, responsable: sesion.usuario
      };
    });
  }

  const listarPreparaciones = () => bd.prepare(`SELECT p.id, r.nombre AS receta, p.veces, p.costo_total, p.fecha, p.responsable
    FROM preparaciones p JOIN recetas r ON r.id = p.receta_id ORDER BY p.id DESC LIMIT 50`).all();

  // RF10: insumos por debajo de su mínimo.
  const alertas = () => listarInsumos().filter((i) => i.bajo_minimo).map((i) => ({ ...i, faltante: redondear(i.minimo - i.saldo, 3) }));

  return { listarInsumos, crearInsumo, historial, registrarMovimiento, listarRecetas, obtenerReceta, crearReceta, registrarPreparacion, listarPreparaciones, alertas };
}

module.exports = { crearServicio, UNIDADES };
