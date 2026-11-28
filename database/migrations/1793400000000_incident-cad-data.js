exports.up = (pgm) => {
  pgm.sql(`ALTER TABLE incidentes ADD COLUMN datos_cad JSONB NOT NULL DEFAULT '{}';`);
};
exports.down = (pgm) => {
  pgm.sql('ALTER TABLE incidentes DROP COLUMN datos_cad;');
};
