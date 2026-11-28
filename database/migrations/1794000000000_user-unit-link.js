exports.up = (pgm) => {
  pgm.sql(`ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS unidad_id UUID REFERENCES unidades(id);`);
};
exports.down = (pgm) => {
  pgm.sql('ALTER TABLE usuarios DROP COLUMN unidad_id;');
};
