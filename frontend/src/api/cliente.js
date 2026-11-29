import axios from 'axios';

// Cliente HTTP único de la aplicación.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 8000
});

let sesionActual = null;
export function usarSesionEnSolicitudes(sesion) {
  sesionActual = sesion;
}

// Antes de cada solicitud se agregan el usuario y el rol de la sesión.
api.interceptors.request.use((config) => {
  if (sesionActual) {
    config.headers['X-Usuario'] = encodeURIComponent(sesionActual.usuario);
    config.headers['X-Rol'] = sesionActual.rol;
  }
  return config;
});

// Las respuestas con error se convierten en un objeto uniforme para las pantallas.
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    const datos = error.response?.data;
    return Promise.reject({
      estado: error.response?.status || 0,
      mensaje: datos?.mensaje || 'No se pudo conectar con el servidor',
      detalles: datos?.detalles || []
    });
  }
);

export default api;
