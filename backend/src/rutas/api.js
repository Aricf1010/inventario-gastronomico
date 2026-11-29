// Rutas REST de la API. Cada recurso responde con JSON y con el código HTTP que corresponde.
const express = require('express');
const { exigirRol, ROLES } = require('../intermedios/sesion');
const { idDeRuta } = require('../intermedios/errores');

function crearRutas(servicio) {
  const rutas = express.Router();

  rutas.get('/salud', (req, res) => res.json({ estado: 'ok', fecha: new Date().toISOString() }));
  rutas.get('/roles', (req, res) => res.json(ROLES));

  // Insumos
  rutas.get('/insumos', (req, res) => res.json(servicio.listarInsumos()));
  rutas.post('/insumos', exigirRol('administracion', 'inventario'), (req, res) => {
    res.status(201).json(servicio.crearInsumo(req.body || {}));
  });
  rutas.get('/insumos/:id/movimientos', (req, res) => res.json(servicio.historial(idDeRuta(req.params.id))));

  // Movimientos: las entradas las registra inventario; los ajustes exigen permiso.
  rutas.post('/movimientos', exigirRol('administracion', 'inventario'), (req, res) => {
    res.status(201).json(servicio.registrarMovimiento(req.body || {}, req.sesion));
  });

  // Recetas y su costo
  rutas.get('/recetas', (req, res) => res.json(servicio.listarRecetas()));
  rutas.get('/recetas/:id', (req, res) => res.json(servicio.obtenerReceta(idDeRuta(req.params.id))));
  rutas.post('/recetas', exigirRol('administracion', 'cocina'), (req, res) => {
    res.status(201).json(servicio.crearReceta(req.body || {}));
  });

  // Preparaciones: descuentan los ingredientes de la receta
  rutas.get('/preparaciones', (req, res) => res.json(servicio.listarPreparaciones()));
  rutas.post('/preparaciones', exigirRol('administracion', 'cocina'), (req, res) => {
    res.status(201).json(servicio.registrarPreparacion(req.body || {}, req.sesion));
  });

  // Alertas de existencias bajas
  rutas.get('/alertas', (req, res) => res.json(servicio.alertas()));

  return rutas;
}

module.exports = { crearRutas };
