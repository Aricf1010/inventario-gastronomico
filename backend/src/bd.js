// Acceso a la base de datos SQLite con el módulo integrado de Node.js.
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS insumos (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo         TEXT NOT NULL UNIQUE,
  nombre         TEXT NOT NULL,
  unidad_base    TEXT NOT NULL CHECK (unidad_base IN ('g', 'ml', 'und')),
  minimo         REAL NOT NULL DEFAULT 0 CHECK (minimo >= 0),
  saldo          REAL NOT NULL DEFAULT 0 CHECK (saldo >= 0),
  costo_unitario REAL NOT NULL DEFAULT 0 CHECK (costo_unitario >= 0)
);

CREATE TABLE IF NOT EXISTS recetas (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre   TEXT NOT NULL UNIQUE,
  porciones REAL NOT NULL CHECK (porciones > 0)
);

CREATE TABLE IF NOT EXISTS receta_ingredientes (
  receta_id INTEGER NOT NULL REFERENCES recetas(id) ON DELETE CASCADE,
  insumo_id INTEGER NOT NULL REFERENCES insumos(id),
  cantidad  REAL NOT NULL CHECK (cantidad > 0),
  PRIMARY KEY (receta_id, insumo_id)
);

CREATE TABLE IF NOT EXISTS preparaciones (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  receta_id   INTEGER NOT NULL REFERENCES recetas(id),
  veces       REAL NOT NULL CHECK (veces > 0),
  clave       TEXT NOT NULL UNIQUE,
  costo_total REAL NOT NULL,
  fecha       TEXT NOT NULL,
  responsable TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS movimientos (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  insumo_id      INTEGER NOT NULL REFERENCES insumos(id),
  tipo           TEXT NOT NULL CHECK (tipo IN ('entrada', 'consumo', 'ajuste')),
  cantidad       REAL NOT NULL,
  valor          REAL NOT NULL DEFAULT 0,
  saldo_despues  REAL NOT NULL,
  motivo         TEXT,
  preparacion_id INTEGER REFERENCES preparaciones(id),
  fecha          TEXT NOT NULL,
  responsable    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_movimientos_insumo ON movimientos (insumo_id, id);
`;

// Datos de demostración para recorrer la aplicación desde el primer arranque.
function sembrar(bd) {
  const hay = bd.prepare('SELECT COUNT(*) AS total FROM insumos').get().total;
  if (hay > 0) return;
  const ahora = new Date().toISOString();
  const insumo = bd.prepare('INSERT INTO insumos (codigo, nombre, unidad_base, minimo, saldo, costo_unitario) VALUES (?, ?, ?, ?, ?, ?)');
  const mov = bd.prepare("INSERT INTO movimientos (insumo_id, tipo, cantidad, valor, saldo_despues, fecha, responsable) VALUES (?, 'entrada', ?, ?, ?, ?, 'carga inicial')");
  const demo = [
    ['HAR-001', 'Harina de trigo', 'g', 1000, 2000, 5],
    ['AZU-001', 'Azúcar', 'g', 500, 1500, 4],
    ['LEC-001', 'Leche entera', 'ml', 1000, 3000, 3.2],
    ['HUE-001', 'Huevo', 'und', 12, 30, 600],
    ['MAN-001', 'Mantequilla', 'g', 300, 250, 28]
  ];
  for (const [codigo, nombre, unidad, minimo, saldo, costo] of demo) {
    const id = insumo.run(codigo, nombre, unidad, minimo, saldo, costo).lastInsertRowid;
    mov.run(id, saldo, saldo * costo, saldo, ahora);
  }
  const receta = bd.prepare('INSERT INTO recetas (nombre, porciones) VALUES (?, ?)').run('Torta de vainilla', 6).lastInsertRowid;
  const ing = bd.prepare('INSERT INTO receta_ingredientes (receta_id, insumo_id, cantidad) VALUES (?, ?, ?)');
  ing.run(receta, 1, 300);
  ing.run(receta, 2, 200);
  ing.run(receta, 3, 250);
  ing.run(receta, 4, 3);
  ing.run(receta, 5, 120);
}

function abrirBD(ruta, { conDatosDemo = true } = {}) {
  if (ruta !== ':memory:') fs.mkdirSync(path.dirname(ruta), { recursive: true });
  const bd = new DatabaseSync(ruta);
  bd.exec('PRAGMA foreign_keys = ON;');
  bd.exec(ESQUEMA);
  if (conDatosDemo) sembrar(bd);
  return bd;
}

// Ejecuta una función dentro de una transacción: o se guarda todo o no se guarda nada.
function enTransaccion(bd, trabajo) {
  bd.exec('BEGIN');
  try {
    const resultado = trabajo();
    bd.exec('COMMIT');
    return resultado;
  } catch (error) {
    bd.exec('ROLLBACK');
    throw error;
  }
}

module.exports = { abrirBD, enTransaccion };
