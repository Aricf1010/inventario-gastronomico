# Guía de la pantalla de alertas

La pantalla **Alertas de existencias** responde una pregunta: qué insumos hay que reponer. Cubre el requisito RF10 de la propuesta.

## Qué muestra

Una fila por cada insumo cuya existencia está por debajo de su mínimo.

| Columna | Significado |
| --- | --- |
| Código | Código único del insumo. |
| Insumo | Nombre, con enlace al historial que explica su saldo. |
| Existencia | Saldo actual en la unidad base del insumo. |
| Mínimo | Cantidad mínima definida al registrar el insumo. |
| Faltante | Mínimo menos existencia: lo que falta para volver al mínimo. |

Las filas se ordenan por urgencia. Primero aparece el insumo al que le falta una proporción mayor de su mínimo, de modo que 2 unidades de 12 pesan menos que 170 g de 300.

Si ningún insumo está por debajo de su mínimo, la pantalla lo dice con un aviso. Si la consulta falla, muestra el error y el botón **Volver a consultar**.

## Cómo se usa

1. Entre a **Alertas** desde la barra superior. La pueden ver los tres roles.
2. Revise los faltantes y abra un insumo para ver sus movimientos.
3. Con la sesión de administración o de responsable de inventario, registre la entrada en **Movimientos**.
4. Vuelva a **Alertas**. El insumo sale de la lista cuando su existencia alcanza el mínimo.

## De dónde salen los datos

La pantalla consulta `GET /api/alertas`. La API compara el saldo de cada insumo con su mínimo y devuelve los que están por debajo, con el faltante ya calculado. El mínimo se define al registrar el insumo, en la pantalla **Insumos**.

## Archivos

| Archivo | Contenido |
| --- | --- |
| `frontend/src/paginas/Alertas.jsx` | La pantalla: estados con `useState`, consulta con `useEffect` y Axios. |
| `frontend/src/App.jsx` | La ruta `/alertas`. |
| `frontend/src/componentes/Navegacion.jsx` | El enlace de la barra. |
