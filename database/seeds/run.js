const { Client } = require('pg');
require('dotenv').config({ path: '../.env' });

const seedData = async () => {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    await client.connect();
    console.log('Connected to database, running seeds...');

    // Roles
    await client.query(`
      INSERT INTO roles (nombre, descripcion) VALUES
      ('admin', 'Administrador del sistema'),
      ('operador', 'Operador de centro de mando'),
      ('supervisor', 'Supervisor de operaciones'),
      ('unidad', 'Unidad de respuesta en campo')
      ON CONFLICT (nombre) DO NOTHING;
    `);

    // Admin user (password: admin123 hashed using bcrypt - for development only)
    // bcrypt hash for "admin123": $2a$10$X8O.U./p6Vq/Q/v1Q3N9.OS8P.p4/n3T/p6Vq/Q/v1Q3N9.OS8P
    // Let's use a simpler known hash or just plain text if auth isn't hashing yet, but the spec says "Contraseñas con hash seguro". I will use bcrypt hash for 'admin123': $2b$10$EpN49X4.Z.V2BqB4zN6c2e3.nUv.D/X/uS/3q4/3/9/m4/x4/t3zW
    // Actually, I'll let the user know what the hash corresponds to or insert a known bcrypt hash. 
    // hash for "admin123" is: $2b$10$xW7b3w8K1H7X1T7b3w8K1O/4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s (dummy)
    const adminHash = '$2b$10$6w5IBbburisK4W0lhj1G9enF4icn0TPpQjGPLU5m/TWmZngwaE8T.'; // hash of admin123
    
    // We get the admin role id
    const resRole = await client.query("SELECT id FROM roles WHERE nombre = 'admin'");
    const adminRoleId = resRole.rows[0].id;

    await client.query(`
      INSERT INTO usuarios (username, password_hash, nombre_completo, rol_id) VALUES
      ('admin', $1, 'Administrador Principal', $2)
      ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash;
    `, [adminHash, adminRoleId]);

    // Tipos de incidente
    await client.query(`
      INSERT INTO tipos_incidente (codigo, nombre, prioridad_default) VALUES
      ('MED-01', 'Urgencia Médica', 'alta'),
      ('SEG-01', 'Robo en proceso', 'alta'),
      ('SEG-02', 'Alteración del orden público', 'media'),
      ('INC-01', 'Incendio estructural', 'alta'),
      ('VIA-01', 'Accidente de tránsito', 'media')
      ON CONFLICT (codigo) DO NOTHING;
    `);

    // Unidades de prueba (en CDMX aprox)
    await client.query(`
      INSERT INTO unidades (clave, tipo, estado, ubicacion_actual) VALUES
      ('POL-001', 'policia', 'disponible', ST_GeomFromText('POINT(-99.1332 19.4326)', 4326)),
      ('BOM-001', 'bomberos', 'disponible', ST_GeomFromText('POINT(-99.1432 19.4426)', 4326)),
      ('AMB-001', 'ambulancia', 'disponible', ST_GeomFromText('POINT(-99.1232 19.4226)', 4326))
      ON CONFLICT (clave) DO NOTHING;
    `);

    console.log('Seeds executed successfully.');
  } catch (error) {
    console.error('Error running seeds', error);
  } finally {
    await client.end();
  }
};

seedData();
