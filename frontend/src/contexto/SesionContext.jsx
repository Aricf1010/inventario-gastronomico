import { createContext, useContext, useEffect, useState } from 'react';
import { usarSesionEnSolicitudes } from '../api/cliente.js';

// Usuarios de demostración, uno por cada rol de la propuesta.
export const USUARIOS = [
  { usuario: 'Administración', rol: 'administracion' },
  { usuario: 'Responsable de inventario', rol: 'inventario' },
  { usuario: 'Jefe de cocina', rol: 'cocina' }
];

const SesionContext = createContext(null);

function sesionGuardada() {
  try {
    const guardada = JSON.parse(localStorage.getItem('sesion'));
    return USUARIOS.find((u) => u.rol === guardada?.rol) || USUARIOS[1];
  } catch {
    return USUARIOS[1];
  }
}

export function ProveedorSesion({ children }) {
  const [sesion, setSesion] = useState(sesionGuardada);
  usarSesionEnSolicitudes(sesion);

  useEffect(() => {
    localStorage.setItem('sesion', JSON.stringify(sesion));
  }, [sesion]);

  const cambiarRol = (rol) => setSesion(USUARIOS.find((u) => u.rol === rol) || USUARIOS[1]);
  const puede = (...roles) => roles.includes(sesion.rol);

  return <SesionContext.Provider value={{ sesion, cambiarRol, puede }}>{children}</SesionContext.Provider>;
}

export function useSesion() {
  const contexto = useContext(SesionContext);
  if (!contexto) throw new Error('useSesion debe usarse dentro de ProveedorSesion');
  return contexto;
}
