import { NavLink } from 'react-router-dom';
import { USUARIOS, useSesion } from '../contexto/SesionContext.jsx';

const enlaces = [
  { a: '/', texto: 'Inicio', fin: true },
  { a: '/insumos', texto: 'Insumos' },
  { a: '/movimientos', texto: 'Movimientos' },
  { a: '/recetas', texto: 'Recetas' },
  { a: '/preparaciones', texto: 'Preparaciones' },
  { a: '/alertas', texto: 'Alertas' }
];

export default function Navegacion() {
  const { sesion, cambiarRol } = useSesion();
  return (
    <header className="barra">
      <div className="barra-contenido">
        <span className="marca">Inventario gastronómico</span>
        <nav aria-label="Principal">
          {enlaces.map((e) => (
            <NavLink key={e.a} to={e.a} end={e.fin} className={({ isActive }) => (isActive ? 'enlace activo' : 'enlace')}>
              {e.texto}
            </NavLink>
          ))}
        </nav>
        <label className="selector-rol">
          <span>Sesión</span>
          <select value={sesion.rol} onChange={(e) => cambiarRol(e.target.value)}>
            {USUARIOS.map((u) => (
              <option key={u.rol} value={u.rol}>
                {u.usuario}
              </option>
            ))}
          </select>
        </label>
      </div>
    </header>
  );
}
