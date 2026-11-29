import { useEffect, useRef, useState } from 'react';
import api from '../api/cliente.js';
import Aviso from '../componentes/Aviso.jsx';
import { useInventario } from '../contexto/InventarioContext.jsx';
import { comoFecha, comoPesos, nuevaClave } from '../formato.js';

export default function Preparaciones() {
  const { recetas, registrarPreparacion } = useInventario();
  const [recetaId, setRecetaId] = useState('');
  const [veces, setVeces] = useState('1');
  const [resultado, setResultado] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [historial, setHistorial] = useState([]);
  // La clave identifica el intento: si se reenvía el mismo formulario, el servidor no lo registra dos veces.
  const clave = useRef(nuevaClave());

  const cargarHistorial = () => api.get('/preparaciones').then((r) => setHistorial(r.data)).catch(() => setHistorial([]));
  useEffect(() => {
    cargarHistorial();
  }, []);

  const receta = recetas.find((r) => String(r.id) === recetaId);

  async function registrar(e) {
    e.preventDefault();
    setEnviando(true);
    setResultado(null);
    try {
      const preparacion = await registrarPreparacion({ receta_id: Number(recetaId), veces: Number(veces), clave: clave.current });
      setResultado({ tipo: 'exito', mensaje: `Se registró ${preparacion.receta} por ${comoPesos(preparacion.costo_total)} y se descontaron sus ingredientes.` });
      clave.current = nuevaClave();
      cargarHistorial();
    } catch (error) {
      setResultado({ tipo: 'error', mensaje: error.mensaje, detalles: error.detalles });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <h1>Preparaciones</h1>
      <p className="entrada">Al registrar una preparación se descuentan del inventario los ingredientes de su receta.</p>
      <section className="tarjeta">
        <form onSubmit={registrar} className="formulario">
          <label className="campo crecer">
            <span>Receta</span>
            <select value={recetaId} onChange={(e) => setRecetaId(e.target.value)} required>
              <option value="">Elija una receta</option>
              {recetas.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            <span>Veces preparada</span>
            <input type="number" min="0.1" step="any" value={veces} onChange={(e) => setVeces(e.target.value)} required />
          </label>
          <button className="boton" disabled={enviando}>
            {enviando ? 'Registrando…' : 'Registrar preparación'}
          </button>
        </form>
        {receta && (
          <p className="ayuda">
            Costo estimado: {comoPesos(receta.costo_total * (Number(veces) || 0))} en total y {comoPesos(receta.costo_por_porcion)} por porción.
          </p>
        )}
        <Aviso {...resultado} />
      </section>

      <section className="tarjeta">
        <h2>Últimas preparaciones</h2>
        {historial.length === 0 ? (
          <p className="vacio">Todavía no se han registrado preparaciones.</p>
        ) : (
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Receta</th>
                  <th className="derecha">Veces</th>
                  <th className="derecha">Costo</th>
                  <th>Responsable</th>
                </tr>
              </thead>
              <tbody>
                {historial.map((p) => (
                  <tr key={p.id}>
                    <td>{comoFecha(p.fecha)}</td>
                    <td>{p.receta}</td>
                    <td className="derecha">{p.veces}</td>
                    <td className="derecha">{comoPesos(p.costo_total)}</td>
                    <td>{p.responsable}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
