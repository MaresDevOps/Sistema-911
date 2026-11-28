exports.up = pgm => pgm.sql(`
  ALTER TABLE unidades DROP CONSTRAINT unidades_clave_key;
  CREATE UNIQUE INDEX unidades_clave_activa ON unidades(clave) WHERE eliminado_at IS NULL;
`);
exports.down = pgm => pgm.sql(`
  DROP INDEX unidades_clave_activa;
  ALTER TABLE unidades ADD CONSTRAINT unidades_clave_key UNIQUE(clave);
`);
