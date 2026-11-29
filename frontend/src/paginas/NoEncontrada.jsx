import { Link } from 'react-router-dom';

export default function NoEncontrada() {
  return (
    <section className="tarjeta">
      <h1>Página no encontrada</h1>
      <p>
        La dirección no corresponde a ninguna pantalla. <Link to="/">Volver al inicio</Link>.
      </p>
    </section>
  );
}
