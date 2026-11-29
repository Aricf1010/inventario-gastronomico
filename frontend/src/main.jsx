import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ProveedorSesion } from './contexto/SesionContext.jsx';
import { ProveedorInventario } from './contexto/InventarioContext.jsx';
import './estilos.css';

createRoot(document.getElementById('raiz')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ProveedorSesion>
        <ProveedorInventario>
          <App />
        </ProveedorInventario>
      </ProveedorSesion>
    </BrowserRouter>
  </React.StrictMode>
);
