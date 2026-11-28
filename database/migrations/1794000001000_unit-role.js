exports.up = (pgm) => {
  pgm.sql(`INSERT INTO roles(nombre,descripcion)
    SELECT 'unidad','Unidad en campo - acceso desde la app movil'
    WHERE NOT EXISTS (SELECT 1 FROM roles WHERE nombre='unidad');`);
};
exports.down = (pgm) => {
  pgm.sql(`UPDATE usuarios SET rol_id=(SELECT id FROM roles WHERE nombre='operador') WHERE rol_id=(SELECT id FROM roles WHERE nombre='unidad');`);
  pgm.sql(`DELETE FROM roles WHERE nombre='unidad';`);
};
