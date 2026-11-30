import { Route, Routes } from 'react-router-dom';
import Navegacion from './componentes/Navegacion.jsx';
import RutaProtegida from './componentes/RutaProtegida.jsx';
import Aviso from './componentes/Aviso.jsx';
import { useInventario } from './contexto/InventarioContext.jsx';
import Inicio from './paginas/Inicio.jsx';
import Insumos from './paginas/Insumos.jsx';
import InsumoDetalle from './paginas/InsumoDetalle.jsx';
import Movimientos from './paginas/Movimientos.jsx';
import Recetas from './paginas/Recetas.jsx';
import Preparaciones from './paginas/Preparaciones.jsx';
import Alertas from './paginas/Alertas.jsx';
import NoEncontrada from './paginas/NoEncontrada.jsx';

export default function App() {
  const { error, recargar } = useInventario();
  return (
    <>
      <Navegacion />
      <main className="contenido">
        {error && (
          <div className="fila">
            <Aviso tipo="error" mensaje={error} />
            <button type="button" className="boton secundario" onClick={recargar}>
              Reintentar
            </button>
          </div>
        )}
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/insumos" element={<Insumos />} />
          <Route path="/insumos/:id" element={<InsumoDetalle />} />
          <Route
            path="/movimientos"
            element={
              <RutaProtegida roles={['administracion', 'inventario']}>
                <Movimientos />
              </RutaProtegida>
            }
          />
          <Route path="/recetas" element={<Recetas />} />
          <Route
            path="/preparaciones"
            element={
              <RutaProtegida roles={['administracion', 'cocina']}>
                <Preparaciones />
              </RutaProtegida>
            }
          />
          <Route path="/alertas" element={<Alertas />} />
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </main>
      <footer className="pie">
        Datos de demostración · <a href="/api/docs">Documentación de la API (Swagger)</a>
      </footer>
    </>
  );
}
