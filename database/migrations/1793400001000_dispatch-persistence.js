exports.up = pgm => {
  pgm.sql(`
    ALTER TABLE unidades ADD COLUMN datos_cad JSONB NOT NULL DEFAULT '{}';
    CREATE UNIQUE INDEX despacho_unidad_activa ON incidentes_unidades(unidad_id)
      WHERE fecha_liberacion IS NULL AND estado NOT IN ('liberado', 'rechazado');
    CREATE UNIQUE INDEX despacho_incidente_activo ON incidentes_unidades(incidente_id)
      WHERE fecha_liberacion IS NULL AND estado NOT IN ('liberado', 'rechazado');
  `);
};
exports.down = pgm => {
  pgm.sql(`DROP INDEX despacho_incidente_activo; DROP INDEX despacho_unidad_activa;
    ALTER TABLE unidades DROP COLUMN datos_cad;`);
};
