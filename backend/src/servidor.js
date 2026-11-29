const { crearApp } = require('./app');

const PUERTO = Number(process.env.PORT) || 4000;
const app = crearApp({ rutaBD: process.env.RUTA_BD || undefined });

app.listen(PUERTO, () => {
  console.log(`API de inventario en http://localhost:${PUERTO}/api`);
  console.log(`Documentación Swagger en http://localhost:${PUERTO}/api/docs`);
});
