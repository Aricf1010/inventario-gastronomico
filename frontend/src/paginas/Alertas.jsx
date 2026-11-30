import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/cliente.js';
import Aviso from '../componentes/Aviso.jsx';
import { comoCantidad } from '../formato.js';

// RF10: lista de insumos cuyo saldo está por debajo del mínimo definido.
export default function Alertas() {
  const [alertas, setAlertas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get('/alertas')
      .then((respuesta) => setAlertas(respuesta.data))
      .catch((e) => setError(e))
      .finally(() => setCargando(false));
  }, []);

  return (
    <>
      <h1>Alertas de existencias</h1>
      <p className="entrada">Insumos que están por debajo de su mínimo y cuánto falta para alcanzarlo.</p>
      <section className="tarjeta">
        {cargando ? (
          <p className="cargando">Consultando existencias…</p>
        ) : error ? (
          <Aviso tipo="error" mensaje={error.mensaje} detalles={error.detalles} />
        ) : alertas.length === 0 ? (
          <Aviso tipo="exito" mensaje="Todos los insumos están por encima de su mínimo." />
        ) : (
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Insumo</th>
                  <th className="derecha">Existencia</th>
                  <th className="derecha">Mínimo</th>
                  <th className="derecha">Faltante</th>
                </tr>
              </thead>
              <tbody>
                {alertas.map((i) => (
                  <tr key={i.id}>
                    <td>{i.codigo}</td>
                    <td>
                      <Link to={`/insumos/${i.id}`}>{i.nombre}</Link>
                    </td>
                    <td className="derecha">{comoCantidad(i.saldo, i.unidad_base)}</td>
                    <td className="derecha">{comoCantidad(i.minimo, i.unidad_base)}</td>
                    <td className="derecha">
                      <span className="etiqueta alerta">{comoCantidad(i.faltante, i.unidad_base)}</span>
                    </td>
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
