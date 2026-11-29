import { useState } from 'react';
import { Link } from 'react-router-dom';
import Aviso from '../componentes/Aviso.jsx';
import { useInventario } from '../contexto/InventarioContext.jsx';
import { useSesion } from '../contexto/SesionContext.jsx';
import { comoCantidad, comoPesos } from '../formato.js';

const formularioVacio = { codigo: '', nombre: '', unidad_base: 'g', minimo: '' };

export default function Insumos() {
  const { insumos, cargando, crearInsumo } = useInventario();
  const { puede } = useSesion();
  const [busqueda, setBusqueda] = useState('');
  const [formulario, setFormulario] = useState(formularioVacio);
  const [resultado, setResultado] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const filtro = busqueda.trim().toLowerCase();
  const visibles = insumos.filter((i) => !filtro || i.nombre.toLowerCase().includes(filtro) || i.codigo.toLowerCase().includes(filtro));

  const cambiar = (e) => setFormulario({ ...formulario, [e.target.name]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    setResultado(null);
    try {
      const insumo = await crearInsumo({ ...formulario, minimo: formulario.minimo === '' ? 0 : Number(formulario.minimo) });
      setResultado({ tipo: 'exito', mensaje: `Se registró ${insumo.nombre} con el código ${insumo.codigo}.` });
      setFormulario(formularioVacio);
    } catch (error) {
      setResultado({ tipo: 'error', mensaje: error.mensaje, detalles: error.detalles });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <h1>Insumos</h1>
      <p className="entrada">Existencia, mínimo y costo por unidad base de cada insumo.</p>

      <section className="tarjeta">
        <div className="fila">
          <label className="campo crecer">
            <span>Buscar por nombre o código</span>
            <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Ejemplo: harina" />
          </label>
        </div>
        {cargando ? (
          <p className="cargando">Cargando insumos…</p>
        ) : visibles.length === 0 ? (
          <p className="vacio">No hay insumos que coincidan con la búsqueda.</p>
        ) : (
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Insumo</th>
                  <th className="derecha">Existencia</th>
                  <th className="derecha">Mínimo</th>
                  <th className="derecha">Costo unitario</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((i) => (
                  <tr key={i.id}>
                    <td>{i.codigo}</td>
                    <td>
                      <Link to={`/insumos/${i.id}`}>{i.nombre}</Link>
                    </td>
                    <td className="derecha">{comoCantidad(i.saldo, i.unidad_base)}</td>
                    <td className="derecha">{comoCantidad(i.minimo, i.unidad_base)}</td>
                    <td className="derecha">
                      {comoPesos(i.costo_unitario)} / {i.unidad_base}
                    </td>
                    <td>{i.bajo_minimo ? <span className="etiqueta alerta">Bajo el mínimo</span> : <span className="etiqueta">Suficiente</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {puede('administracion', 'inventario') && (
        <section className="tarjeta">
          <h2>Registrar un insumo</h2>
          <form onSubmit={guardar} className="formulario">
            <label className="campo">
              <span>Código</span>
              <input name="codigo" value={formulario.codigo} onChange={cambiar} required maxLength={20} placeholder="ACE-001" />
            </label>
            <label className="campo crecer">
              <span>Nombre</span>
              <input name="nombre" value={formulario.nombre} onChange={cambiar} required maxLength={80} placeholder="Aceite vegetal" />
            </label>
            <label className="campo">
              <span>Unidad base</span>
              <select name="unidad_base" value={formulario.unidad_base} onChange={cambiar}>
                <option value="g">Gramos (g)</option>
                <option value="ml">Mililitros (ml)</option>
                <option value="und">Unidades (und)</option>
              </select>
            </label>
            <label className="campo">
              <span>Mínimo</span>
              <input name="minimo" type="number" min="0" step="any" value={formulario.minimo} onChange={cambiar} placeholder="0" />
            </label>
            <button className="boton" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Guardar insumo'}
            </button>
          </form>
          <Aviso {...resultado} />
        </section>
      )}
    </>
  );
}
