import { useState } from 'react';
import Aviso from '../componentes/Aviso.jsx';
import { useInventario } from '../contexto/InventarioContext.jsx';
import { useSesion } from '../contexto/SesionContext.jsx';
import { comoCantidad, comoFecha, comoPesos } from '../formato.js';

const ingredienteVacio = { insumo_id: '', cantidad: '' };

export default function Recetas() {
  const { recetas, insumos, cargando, crearReceta } = useInventario();
  const { puede } = useSesion();
  const [nombre, setNombre] = useState('');
  const [porciones, setPorciones] = useState('');
  const [ingredientes, setIngredientes] = useState([ingredienteVacio]);
  const [resultado, setResultado] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cambiarIngrediente = (n, campo, valor) => setIngredientes(ingredientes.map((ing, i) => (i === n ? { ...ing, [campo]: valor } : ing)));
  const quitarIngrediente = (n) => setIngredientes(ingredientes.filter((_, i) => i !== n));

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    setResultado(null);
    try {
      const receta = await crearReceta({
        nombre,
        porciones: Number(porciones),
        ingredientes: ingredientes.map((ing) => ({ insumo_id: Number(ing.insumo_id), cantidad: Number(ing.cantidad) }))
      });
      setResultado({ tipo: 'exito', mensaje: `${receta.nombre} cuesta ${comoPesos(receta.costo_total)} y ${comoPesos(receta.costo_por_porcion)} por porción.` });
      setNombre('');
      setPorciones('');
      setIngredientes([ingredienteVacio]);
    } catch (error) {
      setResultado({ tipo: 'error', mensaje: error.mensaje, detalles: error.detalles });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <h1>Recetas</h1>
      <p className="entrada">Costo de ingredientes por receta y por porción, con los costos unitarios vigentes.</p>

      {cargando ? (
        <p className="cargando">Cargando recetas…</p>
      ) : recetas.length === 0 ? (
        <p className="vacio">Todavía no hay recetas.</p>
      ) : (
        <div className="rejilla">
          {recetas.map((r) => (
            <article key={r.id} className="tarjeta">
              <h2>{r.nombre}</h2>
              <p className="costos">
                <span>
                  <strong>{comoPesos(r.costo_total)}</strong> la receta
                </span>
                <span>
                  <strong>{comoPesos(r.costo_por_porcion)}</strong> por porción ({r.porciones})
                </span>
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Ingrediente</th>
                    <th className="derecha">Cantidad</th>
                    <th className="derecha">Costo</th>
                  </tr>
                </thead>
                <tbody>
                  {r.ingredientes.map((ing) => (
                    <tr key={ing.insumo_id}>
                      <td>{ing.nombre}</td>
                      <td className="derecha">{comoCantidad(ing.cantidad, ing.unidad_base)}</td>
                      <td className="derecha">{comoPesos(ing.costo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="ayuda">
                Regla de valoración: {r.regla.toLowerCase()}. Fecha del cálculo: {comoFecha(r.calculado_en)}
              </p>
            </article>
          ))}
        </div>
      )}

      {puede('administracion', 'cocina') && (
        <section className="tarjeta">
          <h2>Definir una receta</h2>
          <form onSubmit={guardar}>
            <div className="formulario">
              <label className="campo crecer">
                <span>Nombre</span>
                <input value={nombre} onChange={(e) => setNombre(e.target.value)} required maxLength={80} placeholder="Galletas de mantequilla" />
              </label>
              <label className="campo">
                <span>Porciones que rinde</span>
                <input type="number" min="0.01" step="any" value={porciones} onChange={(e) => setPorciones(e.target.value)} required />
              </label>
            </div>
            {ingredientes.map((ing, n) => {
              const insumo = insumos.find((i) => String(i.id) === ing.insumo_id);
              return (
                <div className="formulario" key={n}>
                  <label className="campo crecer">
                    <span>Ingrediente {n + 1}</span>
                    <select value={ing.insumo_id} onChange={(e) => cambiarIngrediente(n, 'insumo_id', e.target.value)} required>
                      <option value="">Elija un insumo</option>
                      {insumos.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.nombre}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="campo">
                    <span>Cantidad{insumo ? ` en ${insumo.unidad_base}` : ''}</span>
                    <input type="number" min="0.001" step="any" value={ing.cantidad} onChange={(e) => cambiarIngrediente(n, 'cantidad', e.target.value)} required />
                  </label>
                  {ingredientes.length > 1 && (
                    <button type="button" className="boton secundario" onClick={() => quitarIngrediente(n)}>
                      Quitar
                    </button>
                  )}
                </div>
              );
            })}
            <div className="fila">
              <button type="button" className="boton secundario" onClick={() => setIngredientes([...ingredientes, ingredienteVacio])}>
                Agregar ingrediente
              </button>
              <button className="boton" disabled={enviando}>
                {enviando ? 'Guardando…' : 'Guardar receta'}
              </button>
            </div>
          </form>
          <Aviso {...resultado} />
        </section>
      )}
    </>
  );
}
