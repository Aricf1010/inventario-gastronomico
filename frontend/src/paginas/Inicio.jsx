import { Link } from 'react-router-dom';
import { useInventario } from '../contexto/InventarioContext.jsx';
import { useSesion } from '../contexto/SesionContext.jsx';
import { comoCantidad, comoPesos } from '../formato.js';

export default function Inicio() {
  const { insumos, recetas, cargando } = useInventario();
  const { sesion } = useSesion();
  const bajos = insumos.filter((i) => i.bajo_minimo);
  const valorInventario = insumos.reduce((suma, i) => suma + i.saldo * i.costo_unitario, 0);

  return (
    <>
      <h1>Hola, {sesion.usuario}</h1>
      <p className="entrada">Resumen de existencias, costos y recetas del negocio.</p>
      {cargando ? (
        <p className="cargando">Cargando…</p>
      ) : (
        <>
          <div className="resumen">
            <Link to="/insumos" className="indicador">
              <span className="cifra">{insumos.length}</span>
              <span>insumos registrados</span>
            </Link>
            <Link to="/recetas" className="indicador">
              <span className="cifra">{recetas.length}</span>
              <span>recetas con costo</span>
            </Link>
            <div className="indicador">
              <span className="cifra">{comoPesos(valorInventario)}</span>
              <span>valor de las existencias</span>
            </div>
            <div className={bajos.length ? 'indicador alerta' : 'indicador'}>
              <span className="cifra">{bajos.length}</span>
              <span>insumos bajo el mínimo</span>
            </div>
          </div>
          {bajos.length > 0 && (
            <section className="tarjeta">
              <h2>Existencias bajas</h2>
              <ul className="lista-simple">
                {bajos.map((i) => (
                  <li key={i.id}>
                    <Link to={`/insumos/${i.id}`}>{i.nombre}</Link>: hay {comoCantidad(i.saldo, i.unidad_base)} y el mínimo es{' '}
                    {comoCantidad(i.minimo, i.unidad_base)}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}
