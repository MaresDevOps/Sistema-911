exports.up = (pgm) => {
  pgm.sql(`ALTER TABLE unidades
    ADD COLUMN ultimo_contacto_at timestamptz,
    ADD COLUMN ultima_ubicacion_at timestamptz;`);
};

exports.down = (pgm) => {
  pgm.sql(`ALTER TABLE unidades
    DROP COLUMN ultima_ubicacion_at,
    DROP COLUMN ultimo_contacto_at;`);
};
