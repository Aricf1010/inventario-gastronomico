const express = require('express');
const cors = require('cors');
const path = require('node:path');
const fs = require('node:fs');
const swaggerUi = require('swagger-ui-express');
const especificacion = require('./openapi');
const { abrirBD } = require('./bd');
const { crearServicio } = require('./inventario');
const { crearRutas } = require('./rutas/api');
const { leerSesion } = require('./intermedios/sesion');
const { rutaNoEncontrada, manejarErrores } = require('./intermedios/errores');

function crearApp({ rutaBD, conDatosDemo = true } = {}) {
  const bd = abrirBD(rutaBD || path.join(__dirname, '..', 'datos', 'inventario.sqlite'), { conDatosDemo });
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));
  app.use(leerSesion);

  // Documentación interactiva de la API
  app.get('/api/openapi.json', (req, res) => res.json(especificacion));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(especificacion, { customSiteTitle: 'API de inventario' }));

  app.use('/api', crearRutas(crearServicio(bd)));
  app.use('/api', rutaNoEncontrada);

  // Despliegue: si existe el cliente compilado, la misma API lo sirve.
  const cliente = path.join(__dirname, '..', '..', 'frontend', 'dist');
  if (fs.existsSync(path.join(cliente, 'index.html'))) {
    app.use(express.static(cliente));
    app.get('*', (req, res) => res.sendFile(path.join(cliente, 'index.html')));
  }

  app.use(manejarErrores);
  app.locals.bd = bd;
  return app;
}

module.exports = { crearApp };
