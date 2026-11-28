exports.up = pgm => pgm.sql(`
  ALTER TABLE usuarios ADD COLUMN email VARCHAR(254), ADD COLUMN ultimo_acceso TIMESTAMPTZ;
  ALTER TABLE unidades ADD COLUMN eliminado_at TIMESTAMPTZ;
  INSERT INTO roles(nombre,descripcion) VALUES
    ('admin','Administración de usuarios y recursos'),('supervisor','Gestión de recursos y despacho'),('operador','Atención de llamadas e incidentes')
    ON CONFLICT(nombre) DO NOTHING;
`);
exports.down = pgm => pgm.sql(`ALTER TABLE usuarios DROP COLUMN email, DROP COLUMN ultimo_acceso;
  ALTER TABLE unidades DROP COLUMN eliminado_at;`);
