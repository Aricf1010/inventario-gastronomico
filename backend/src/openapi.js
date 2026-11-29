// Descripción OpenAPI 3 de la API. Swagger UI la muestra en /api/docs.
const encabezadosSesion = [
  { name: 'X-Usuario', in: 'header', required: true, schema: { type: 'string', example: 'Responsable de inventario' }, description: 'Nombre de quien registra la operación' },
  { name: 'X-Rol', in: 'header', required: true, schema: { type: 'string', enum: ['administracion', 'inventario', 'cocina'] }, description: 'Rol con el que se hace la solicitud' }
];

const error = (descripcion) => ({ description: descripcion, content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } });
const json = (ref, descripcion) => ({ description: descripcion, content: { 'application/json': { schema: ref } } });
const cuerpo = (ref) => ({ required: true, content: { 'application/json': { schema: { $ref: ref } } } });
const idRuta = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }];

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'API de inventario y costeo de recetas',
    version: '1.0.0',
    description: 'API REST para registrar insumos, entradas, ajustes, recetas y preparaciones de un negocio gastronómico, y para estimar el costo de ingredientes por receta y por porción.'
  },
  servers: [{ url: '/api', description: 'Servidor actual' }],
  tags: [
    { name: 'Insumos' }, { name: 'Movimientos' }, { name: 'Recetas' }, { name: 'Preparaciones' }, { name: 'Alertas' }
  ],
  paths: {
    '/insumos': {
      get: { tags: ['Insumos'], summary: 'Lista los insumos con su saldo y costo unitario', responses: { 200: json({ type: 'array', items: { $ref: '#/components/schemas/Insumo' } }, 'Lista de insumos') } },
      post: {
        tags: ['Insumos'], summary: 'Registra un insumo con su unidad base', parameters: encabezadosSesion, requestBody: cuerpo('#/components/schemas/InsumoNuevo'),
        responses: { 201: json({ $ref: '#/components/schemas/Insumo' }, 'Insumo creado'), 400: error('Datos inválidos'), 401: error('Falta identificarse'), 403: error('El rol no tiene permiso'), 409: error('El código ya existe') }
      }
    },
    '/insumos/{id}/movimientos': {
      get: { tags: ['Insumos'], summary: 'Historial que explica el saldo de un insumo', parameters: idRuta, responses: { 200: json({ $ref: '#/components/schemas/Historial' }, 'Insumo y sus movimientos'), 400: error('Identificador inválido'), 404: error('El insumo no existe') } }
    },
    '/movimientos': {
      post: {
        tags: ['Movimientos'], summary: 'Registra una entrada o un ajuste de inventario', parameters: encabezadosSesion, requestBody: cuerpo('#/components/schemas/MovimientoNuevo'),
        responses: { 201: json({ type: 'object' }, 'Movimiento registrado y saldo actualizado'), 400: error('Datos inválidos'), 403: error('El rol no tiene permiso'), 404: error('El insumo no existe'), 409: error('El ajuste dejaría el saldo en negativo') }
      }
    },
    '/recetas': {
      get: { tags: ['Recetas'], summary: 'Lista las recetas con su costo por receta y por porción', responses: { 200: json({ type: 'array', items: { $ref: '#/components/schemas/RecetaCosteada' } }, 'Lista de recetas') } },
      post: {
        tags: ['Recetas'], summary: 'Define una receta con sus ingredientes y su rendimiento', parameters: encabezadosSesion, requestBody: cuerpo('#/components/schemas/RecetaNueva'),
        responses: { 201: json({ $ref: '#/components/schemas/RecetaCosteada' }, 'Receta creada'), 400: error('Datos inválidos'), 403: error('El rol no tiene permiso'), 409: error('El nombre ya existe') }
      }
    },
    '/recetas/{id}': {
      get: { tags: ['Recetas'], summary: 'Costo de ingredientes de una receta', parameters: idRuta, responses: { 200: json({ $ref: '#/components/schemas/RecetaCosteada' }, 'Receta con su costo'), 404: error('La receta no existe') } }
    },
    '/preparaciones': {
      get: { tags: ['Preparaciones'], summary: 'Últimas preparaciones registradas', responses: { 200: json({ type: 'array', items: { type: 'object' } }, 'Lista de preparaciones') } },
      post: {
        tags: ['Preparaciones'], summary: 'Registra una preparación y descuenta sus ingredientes', parameters: encabezadosSesion, requestBody: cuerpo('#/components/schemas/PreparacionNueva'),
        responses: { 201: json({ type: 'object' }, 'Preparación registrada'), 400: error('Datos inválidos'), 403: error('El rol no tiene permiso'), 404: error('La receta no existe'), 409: error('Preparación repetida o existencias insuficientes') }
      }
    },
    '/alertas': {
      get: { tags: ['Alertas'], summary: 'Insumos cuyo saldo está por debajo del mínimo', responses: { 200: json({ type: 'array', items: { $ref: '#/components/schemas/Insumo' } }, 'Insumos con existencias bajas') } }
    }
  },
  components: {
    schemas: {
      Error: { type: 'object', properties: { mensaje: { type: 'string' }, detalles: { type: 'array', items: { type: 'object', properties: { campo: { type: 'string' }, mensaje: { type: 'string' } } } } } },
      Insumo: {
        type: 'object',
        properties: {
          id: { type: 'integer' }, codigo: { type: 'string', example: 'HAR-001' }, nombre: { type: 'string', example: 'Harina de trigo' },
          unidad_base: { type: 'string', enum: ['g', 'ml', 'und'] }, minimo: { type: 'number' }, saldo: { type: 'number' },
          costo_unitario: { type: 'number', description: 'Costo por unidad base en pesos colombianos' }, bajo_minimo: { type: 'boolean' }
        }
      },
      InsumoNuevo: {
        type: 'object', required: ['codigo', 'nombre', 'unidad_base'],
        properties: { codigo: { type: 'string', example: 'ACE-001' }, nombre: { type: 'string', example: 'Aceite vegetal' }, unidad_base: { type: 'string', enum: ['g', 'ml', 'und'] }, minimo: { type: 'number', example: 500 } }
      },
      Historial: { type: 'object', properties: { insumo: { $ref: '#/components/schemas/Insumo' }, movimientos: { type: 'array', items: { type: 'object' } } } },
      MovimientoNuevo: {
        type: 'object', required: ['insumo_id', 'tipo', 'cantidad'],
        properties: {
          insumo_id: { type: 'integer', example: 1 }, tipo: { type: 'string', enum: ['entrada', 'ajuste'] },
          cantidad: { type: 'number', example: 1000, description: 'Positiva en entradas. En ajustes puede ser negativa.' },
          valor: { type: 'number', example: 8000, description: 'Valor de compra de la entrada' },
          motivo: { type: 'string', example: 'Conteo físico del cierre', description: 'Obligatorio en los ajustes' }
        }
      },
      RecetaNueva: {
        type: 'object', required: ['nombre', 'porciones', 'ingredientes'],
        properties: {
          nombre: { type: 'string', example: 'Galletas de mantequilla' }, porciones: { type: 'number', example: 12 },
          ingredientes: { type: 'array', items: { type: 'object', properties: { insumo_id: { type: 'integer', example: 1 }, cantidad: { type: 'number', example: 300 } } } }
        }
      },
      RecetaCosteada: {
        type: 'object',
        properties: {
          id: { type: 'integer' }, nombre: { type: 'string' }, porciones: { type: 'number' }, ingredientes: { type: 'array', items: { type: 'object' } },
          costo_total: { type: 'number' }, costo_por_porcion: { type: 'number' }, regla: { type: 'string' }, calculado_en: { type: 'string', format: 'date-time' }
        }
      },
      PreparacionNueva: {
        type: 'object', required: ['receta_id', 'clave'],
        properties: { receta_id: { type: 'integer', example: 1 }, veces: { type: 'number', example: 1 }, clave: { type: 'string', example: 'prep-2026-11-29-0001', description: 'Clave única que evita registrar dos veces la misma preparación' } }
      }
    }
  }
};
