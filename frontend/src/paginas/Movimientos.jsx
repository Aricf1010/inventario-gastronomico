import { useState } from 'react';
import Aviso from '../componentes/Aviso.jsx';
import { useInventario } from '../contexto/InventarioContext.jsx';
import { comoCantidad, comoPesos } from '../formato.js';

const formularioVacio = { insumo_id: '', tipo: 'entrada', cantidad: '', valor: '', motivo: '' };

export default function Movimientos() {
  const { insumos, registrarMovimiento } = useInventario();
  const [formulario, setFormulario] = useState(formularioVacio);
  const [resultado, setResultado] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const elegido = insumos.find((i) => String(i.id) === formulario.insumo_id);
  const esEntrada = formulario.tipo === 'entrada';
  const cambiar = (e) => setFormulario({ ...formulario, [e.target.name]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    setResultado(null);
    try {
      const { insumo } = await registrarMovimiento({
        insumo_id: Number(formulario.insumo_id),
        tipo: formulario.tipo,
        cantidad: Number(formulario.cantidad),
        valor: esEntrada ? Number(formulario.valor) : undefined,
        motivo: esEntrada ? undefined : formulario.motivo
      });
      setResultado({
        tipo: 'exito',
        mensaje: `${insumo.nombre} quedó en ${comoCantidad(insumo.saldo, insumo.unidad_base)}, a ${comoPesos(insumo.costo_unitario)} por ${insumo.unidad_base}.`
      });
      setFormulario({ ...formularioVacio, tipo: formulario.tipo });
    } catch (error) {
      setResultado({ tipo: 'error', mensaje: error.mensaje, detalles: error.detalles });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <h1>Movimientos</h1>
      <p className="entrada">Las entradas suman existencias y actualizan el costo. Los ajustes corrigen el saldo y exigen un motivo.</p>
      <section className="tarjeta">
        <form onSubmit={guardar} className="formulario">
          <label className="campo">
            <span>Tipo</span>
            <select name="tipo" value={formulario.tipo} onChange={cambiar}>
              <option value="entrada">Entrada por compra</option>
              <option value="ajuste">Ajuste de inventario</option>
            </select>
          </label>
          <label className="campo crecer">
            <span>Insumo</span>
            <select name="insumo_id" value={formulario.insumo_id} onChange={cambiar} required>
              <option value="">Elija un insumo</option>
              {insumos.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nombre} ({i.codigo})
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            <span>Cantidad{elegido ? ` en ${elegido.unidad_base}` : ''}</span>
            <input name="cantidad" type="number" step="any" min={esEntrada ? '0.001' : undefined} value={formulario.cantidad} onChange={cambiar} required />
          </label>
          {esEntrada ? (
            <label className="campo">
              <span>Valor de compra (COP)</span>
              <input name="valor" type="number" step="any" min="0" value={formulario.valor} onChange={cambiar} required />
            </label>
          ) : (
            <label className="campo crecer">
              <span>Motivo del ajuste</span>
              <input name="motivo" value={formulario.motivo} onChange={cambiar} required minLength={5} placeholder="Conteo físico del cierre" />
            </label>
          )}
          <button className="boton" disabled={enviando}>
            {enviando ? 'Registrando…' : 'Registrar movimiento'}
          </button>
        </form>
        {elegido && (
          <p className="ayuda">
            Existencia actual de {elegido.nombre}: {comoCantidad(elegido.saldo, elegido.unidad_base)}.
            {!esEntrada && ' Para disminuir el saldo escriba la cantidad con signo negativo.'}
          </p>
        )}
        <Aviso {...resultado} />
      </section>
    </>
  );
}
