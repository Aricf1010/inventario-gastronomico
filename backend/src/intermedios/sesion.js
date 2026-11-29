const { ErrorHttp, sinPermiso } = require('./errores');

// Roles de la propuesta: administración, responsable de inventario y jefe de cocina.
const ROLES = ['administracion', 'inventario', 'cocina'];

// Lee quién hace la solicitud. El cliente envía el usuario y el rol en dos encabezados.
function leerSesion(req, res, next) {
  let usuario = String(req.get('X-Usuario') || '').trim();
  try { usuario = decodeURIComponent(usuario); } catch { /* se conserva el valor recibido */ }
  const rol = String(req.get('X-Rol') || '').trim();
  req.sesion = usuario && ROLES.includes(rol) ? { usuario, rol } : null;
  next();
}

// Exige una sesión y, si se indican, alguno de los roles permitidos.
function exigirRol(...permitidos) {
  return (req, res, next) => {
    if (!req.sesion) return next(new ErrorHttp(401, 'Identifíquese con un usuario y un rol válidos'));
    if (permitidos.length && !permitidos.includes(req.sesion.rol)) {
      return next(sinPermiso(`El rol ${req.sesion.rol} no puede realizar esta operación`));
    }
    next();
  };
}

module.exports = { ROLES, leerSesion, exigirRol };
