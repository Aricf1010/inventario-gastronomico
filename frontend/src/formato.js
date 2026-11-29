// Funciones de presentación compartidas por las pantallas.
const pesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 2 });
const numero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 3 });

export const comoPesos = (valor) => pesos.format(valor ?? 0);
export const comoCantidad = (valor, unidad) => `${numero.format(valor ?? 0)} ${unidad || ''}`.trim();
export const comoFecha = (iso) => new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
export const nuevaClave = () => `prep-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
