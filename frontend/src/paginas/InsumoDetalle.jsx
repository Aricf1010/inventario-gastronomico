import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/cliente.js';
import Aviso from '../componentes/Aviso.jsx';
import { comoCantidad, comoFecha, comoPesos } from '../formato.js';

const nombres = { entrada: 'Entrada', consumo: 'Consumo', ajuste: 'Ajuste' };

export default function InsumoDetalle() {
  const { id } = useParams();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);

  // Cada vez que cambia el identificador de la ruta se consulta el historial.
  useEffect(() => {
    let vigente = true;
    setDatos(null);
    setError(null);
    api
      .get(`/insumos/${id}/movimientos`)
      .then((respuesta) => vigente && setDatos(respuesta.data))
      .catch((e) => vigente && setError(e));
    return () => {
      vigente = false;
    };
  }, [id]);

  if (error) {
    return (
      <section className="tarjeta">
        <h1>No se pudo mostrar el insumo</h1>
        <Aviso tipo="error" mensaje={error.mensaje} detalles={error.detalles} />
        <Link to="/insumos">Volver a insumos</Link>
      </section>
    );
  }
  if (!datos) return <p className="cargando">Cargando historial…</p>;

  const { insumo, movimientos } = datos;
  return (
    <>
      <p>
        <Link to="/insumos">← Insumos</Link>
      </p>
      <h1>{insumo.nombre}</h1>
      <p className="entrada">
        Código {insumo.codigo} · Existencia {comoCantidad(insumo.saldo, insumo.unidad_base)} · Costo {comoPesos(insumo.costo_unitario)} por{' '}
        {insumo.unidad_base}
      </p>
      <section className="tarjeta">
        <h2>Historial que explica el saldo</h2>
        {movimientos.length === 0 ? (
          <p className="vacio">Este insumo todavía no tiene movimientos.</p>
        ) : (
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tipo</th>
                  <th className="derecha">Cantidad</th>
                  <th className="derecha">Saldo después</th>
                  <th>Responsable</th>
                  <th>Motivo</th>
                </tr>
              </thead>
              <tbody>
                {movimientos.map((m) => (
                  <tr key={m.id}>
                    <td>{comoFecha(m.fecha)}</td>
                    <td>
                      <span className={`etiqueta tipo-${m.tipo}`}>{nombres[m.tipo]}</span>
                    </td>
                    <td className="derecha">{comoCantidad(m.cantidad, insumo.unidad_base)}</td>
                    <td className="derecha">{comoCantidad(m.saldo_despues, insumo.unidad_base)}</td>
                    <td>{m.responsable}</td>
                    <td>{m.motivo || (m.preparacion_id ? `Preparación n.º ${m.preparacion_id}` : '')}</td>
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
