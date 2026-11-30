import { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import api from '../api/cliente.js';

const estadoInicial = { insumos: [], recetas: [], cargando: true, error: null };

// Todas las transiciones del estado del inventario pasan por este reductor.
function reductor(estado, accion) {
  switch (accion.tipo) {
    case 'CARGANDO':
      return { ...estado, cargando: true, error: null };
    case 'CARGADO':
      return { insumos: accion.insumos, recetas: accion.recetas, cargando: false, error: null };
    case 'ERROR':
      return { ...estado, cargando: false, error: accion.mensaje };
    case 'INSUMO_AGREGADO':
      return { ...estado, insumos: [...estado.insumos, accion.insumo].sort((a, b) => a.nombre.localeCompare(b.nombre)) };
    case 'INSUMO_ACTUALIZADO':
      return {
        ...estado,
        insumos: estado.insumos.map((i) => (i.id === accion.insumo.id ? { ...accion.insumo, bajo_minimo: accion.insumo.saldo < accion.insumo.minimo } : i))
      };
    default:
      return estado;
  }
}

const InventarioContext = createContext(null);

export function ProveedorInventario({ children }) {
  const [estado, despachar] = useReducer(reductor, estadoInicial);

  const recargar = useCallback(async () => {
    despachar({ tipo: 'CARGANDO' });
    try {
      const [insumos, recetas] = await Promise.all([api.get('/insumos'), api.get('/recetas')]);
      despachar({ tipo: 'CARGADO', insumos: insumos.data, recetas: recetas.data });
    } catch (error) {
      despachar({ tipo: 'ERROR', mensaje: error.mensaje });
    }
  }, []);

  // Carga inicial de insumos y recetas.
  useEffect(() => {
    recargar();
  }, [recargar]);

  async function crearInsumo(datos) {
    const { data } = await api.post('/insumos', datos);
    despachar({ tipo: 'INSUMO_AGREGADO', insumo: { ...data, bajo_minimo: data.saldo < data.minimo } });
    return data;
  }

  // Una entrada cambia el costo unitario del insumo y, con él, el costo de las recetas que lo usan:
  // el insumo se actualiza de inmediato y después se recarga el resto.
  async function registrarMovimiento(datos) {
    const { data } = await api.post('/movimientos', datos);
    despachar({ tipo: 'INSUMO_ACTUALIZADO', insumo: data.insumo });
    await recargar();
    return data;
  }

  // Las recetas y las preparaciones cambian costos y saldos de varios insumos: se recarga todo.
  async function crearReceta(datos) {
    const { data } = await api.post('/recetas', datos);
    await recargar();
    return data;
  }

  async function registrarPreparacion(datos) {
    const { data } = await api.post('/preparaciones', datos);
    await recargar();
    return data;
  }

  const valor = { ...estado, recargar, crearInsumo, registrarMovimiento, crearReceta, registrarPreparacion };
  return <InventarioContext.Provider value={valor}>{children}</InventarioContext.Provider>;
}

export function useInventario() {
  const contexto = useContext(InventarioContext);
  if (!contexto) throw new Error('useInventario debe usarse dentro de ProveedorInventario');
  return contexto;
}
