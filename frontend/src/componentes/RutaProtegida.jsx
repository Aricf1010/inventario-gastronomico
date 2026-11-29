import { Link } from 'react-router-dom';
import { useSesion } from '../contexto/SesionContext.jsx';

// Muestra la pantalla solo a los roles permitidos.
export default function RutaProtegida({ roles, children }) {
  const { sesion, puede } = useSesion();
  if (puede(...roles)) return children;
  return (
    <section className="tarjeta">
      <h1>Sin permiso</h1>
      <p>
        La sesión de <strong>{sesion.usuario}</strong> no puede usar esta pantalla. Cambie de sesión en la barra superior o vuelva al{' '}
        <Link to="/">inicio</Link>.
      </p>
    </section>
  );
}
