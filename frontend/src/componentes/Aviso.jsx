// Mensaje de resultado o de error. Si el servidor envía detalles por campo, se listan.
export default function Aviso({ tipo = 'info', mensaje, detalles = [] }) {
  if (!mensaje) return null;
  return (
    <div className={`aviso aviso-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <p>{mensaje}</p>
      {detalles.length > 0 && (
        <ul>
          {detalles.map((d, i) => (
            <li key={i}>{d.mensaje}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
