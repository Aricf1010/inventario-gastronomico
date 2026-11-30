# Inventario gastronómico

Aplicación web para llevar los insumos, las entradas, los ajustes, las recetas y las preparaciones de un negocio gastronómico, y para estimar el costo de ingredientes por receta y por porción.

Proyecto de la asignatura Desarrollo de aplicaciones web (Corporación Universitaria Iberoamericana). Continúa la propuesta de la Actividad 2 y corresponde a la Actividad 4, Tecnología front end en la construcción de una aplicación web II.

Equipo: Ariana Calderón Fuentes ([Aricf1010](https://github.com/Aricf1010)) y Santiago Duque Mora ([Dumo04](https://github.com/Dumo04)).

La pantalla de alertas se integró desde la rama `ariana/alertas-existencias` con el [pull request 1](https://github.com/Dumo04/inventario-gastronomico/pull/1).

## Tecnologías

| Parte | Tecnología |
| --- | --- |
| API | Node.js, Express, SQLite (módulo `node:sqlite`) |
| Documentación de la API | OpenAPI 3 con Swagger UI |
| Cliente | React 18, React Router, Context API, Axios, Vite |
| Pruebas | `node:test` contra la API con una base en memoria |

## Arquitectura

![Arquitectura de la aplicación](docs/arquitectura.png)

El cliente React habla con la API por HTTP con datos en JSON. La API es la única parte que lee y escribe en la base de datos.

![Modelo de datos](docs/modelo-datos.png)

## Estructura

```
backend/
  src/
    servidor.js        Arranque de la API
    app.js             Configuración de Express, Swagger y despliegue del cliente
    bd.js              Esquema SQLite, datos de demostración y transacciones
    inventario.js      Reglas: saldos, promedio ponderado, costo de recetas
    openapi.js         Descripción OpenAPI que muestra Swagger
    rutas/api.js       Rutas REST
    intermedios/       Sesión por rol y manejo central de errores
  test/api.test.js     Pruebas de los requisitos
frontend/
  src/
    api/cliente.js     Cliente Axios con interceptores
    contexto/          SesionContext (useContext) e InventarioContext (useReducer)
    componentes/       Navegación, ruta protegida y avisos
    paginas/           Inicio, Insumos, Movimientos, Recetas, Preparaciones, Alertas
docs/                  Documento de la actividad y diagramas
```

## Requisitos

Node.js 22.5 o superior. No hace falta instalar una base de datos: SQLite viene con Node.js y el archivo se crea solo en `backend/datos/`.

## Cómo ejecutarla

```bash
npm run instalar      # instala las dependencias de la API y del cliente
npm run dev:api       # API en http://localhost:4000
npm run dev:web       # cliente en http://localhost:5173 (en otra terminal)
```

La documentación interactiva de la API queda en `http://localhost:4000/api/docs`.

## Pruebas

```bash
npm test
```

Las doce pruebas recorren los requisitos de la propuesta: código único, entradas valoradas por promedio ponderado, recetas con costo por porción, preparaciones que no se registran dos veces, ajustes con motivo y permiso, historial que explica el saldo y alertas de existencias bajas.

## Despliegue

```bash
npm run build         # compila el cliente en frontend/dist
npm start             # la API sirve también el cliente en http://localhost:4000
```

En producción basta un solo servicio de Node.js. Variables disponibles en `backend/.env.example`: `PORT`, `RUTA_BD` y `NODE_ENV`.

## Roles de demostración

La barra superior permite cambiar de sesión entre los tres roles de la propuesta.

| Rol | Puede |
| --- | --- |
| Administración | Todo |
| Responsable de inventario | Registrar insumos, entradas y ajustes |
| Jefe de cocina | Definir recetas y registrar preparaciones |

La API recibe el usuario y el rol en los encabezados `X-Usuario` y `X-Rol`. Es un control de demostración; no reemplaza una autenticación con credenciales.

## Requisitos de la propuesta cubiertos

RF01 a RF08 y RF10. Los lotes y las existencias por zona (RF09) quedan para la siguiente iteración.

## Datos

Los insumos y la receta que aparecen al iniciar son de demostración.

