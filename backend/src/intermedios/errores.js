// Errores de la API con su código HTTP y, si aplica, el detalle por campo.
class ErrorHttp extends Error {
  constructor(estado, mensaje, detalles) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}

const solicitudInvalida = (detalles) => new ErrorHttp(400, 'Hay datos que corregir', detalles);
const noEncontrado = (que) => new ErrorHttp(404, `${que} no existe`);
const conflicto = (mensaje, detalles) => new ErrorHttp(409, mensaje, detalles);
const sinPermiso = (mensaje) => new ErrorHttp(403, mensaje);

// Convierte un parámetro de ruta en entero positivo o responde 400.
function idDeRuta(valor) {
  if (!/^[1-9]\d{0,8}$/.test(String(valor))) throw solicitudInvalida([{ campo: 'id', mensaje: 'Debe ser un entero positivo' }]);
  return Number(valor);
}

function rutaNoEncontrada(req, res) {
  res.status(404).json({ mensaje: 'La ruta solicitada no existe' });
}

// Manejador central: toda falla termina aquí con una respuesta JSON coherente.
// eslint-disable-next-line no-unused-vars
function manejarErrores(error, req, res, next) {
  if (error instanceof ErrorHttp) {
    return res.status(error.estado).json({ mensaje: error.message, detalles: error.detalles });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ mensaje: 'El cuerpo de la solicitud no es JSON válido' });
  }
  console.error('[error no controlado]', error);
  return res.status(500).json({ mensaje: 'Ocurrió un error interno. Intente de nuevo.' });
}

module.exports = { ErrorHttp, solicitudInvalida, noEncontrado, conflicto, sinPermiso, idDeRuta, rutaNoEncontrada, manejarErrores };
