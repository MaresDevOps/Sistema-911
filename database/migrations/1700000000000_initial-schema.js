exports.up = (pgm) => {
  pgm.sql(`
    -- Extension PostGIS
    CREATE EXTENSION IF NOT EXISTS postgis;

    -- Roles
    CREATE TABLE roles (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      nombre VARCHAR(50) NOT NULL UNIQUE,
      descripcion TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Usuarios
    CREATE TABLE usuarios (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      username VARCHAR(50) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      nombre_completo VARCHAR(150) NOT NULL,
      rol_id UUID NOT NULL REFERENCES roles(id),
      activo BOOLEAN DEFAULT true,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Tipos de Incidente
    CREATE TABLE tipos_incidente (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      codigo VARCHAR(20) NOT NULL UNIQUE,
      nombre VARCHAR(100) NOT NULL,
      prioridad_default VARCHAR(20) DEFAULT 'media', -- alta, media, baja
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Llamadas
    CREATE TABLE llamadas (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      call_id VARCHAR(100) NOT NULL UNIQUE,
      caller_id VARCHAR(50),
      channel VARCHAR(50),
      provider VARCHAR(50),
      estado VARCHAR(20) NOT NULL, -- incoming, answered, ended
      fecha_hora_entrada TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      fecha_hora_contestada TIMESTAMP WITH TIME ZONE,
      fecha_hora_fin TIMESTAMP WITH TIME ZONE,
      operador_id UUID REFERENCES usuarios(id),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Incidentes
    CREATE TABLE incidentes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      folio SERIAL,
      tipo_incidente_id UUID NOT NULL REFERENCES tipos_incidente(id),
      prioridad VARCHAR(20) NOT NULL, -- alta, media, baja
      descripcion TEXT,
      direccion VARCHAR(255),
      municipio VARCHAR(100),
      ubicacion GEOMETRY(Point, 4326),
      llamada_id UUID REFERENCES llamadas(id),
      estado VARCHAR(30) NOT NULL DEFAULT 'recibido', -- recibido, en_atencion, despachado, en_ruta, en_sitio, finalizado, cancelado
      operador_id UUID REFERENCES usuarios(id),
      observaciones TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Unidades
    CREATE TABLE unidades (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      clave VARCHAR(50) NOT NULL UNIQUE,
      tipo VARCHAR(50) NOT NULL, -- policia, bomberos, ambulancia
      estado VARCHAR(30) NOT NULL DEFAULT 'disponible', -- disponible, ocupado, fuera_de_servicio
      ubicacion_actual GEOMETRY(Point, 4326),
      ultima_actualizacion_gps TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Incidentes - Unidades (Despachos)
    CREATE TABLE incidentes_unidades (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      incidente_id UUID NOT NULL REFERENCES incidentes(id),
      unidad_id UUID NOT NULL REFERENCES unidades(id),
      estado VARCHAR(30) NOT NULL DEFAULT 'asignado', -- asignado, aceptado, rechazado, en_ruta, en_sitio, liberado
      fecha_asignacion TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      fecha_aceptacion TIMESTAMP WITH TIME ZONE,
      fecha_llegada TIMESTAMP WITH TIME ZONE,
      fecha_liberacion TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      UNIQUE(incidente_id, unidad_id)
    );

    -- Personas Antecedentes
    CREATE TABLE personas_antecedentes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      incidente_id UUID REFERENCES incidentes(id),
      nombre VARCHAR(100),
      apellidos VARCHAR(100),
      alias VARCHAR(100),
      notas TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Vehiculos Reportados
    CREATE TABLE vehiculos_reportados (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      incidente_id UUID REFERENCES incidentes(id),
      placa VARCHAR(20),
      marca VARCHAR(50),
      modelo VARCHAR(50),
      color VARCHAR(30),
      notas TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Auditoria Eventos
    CREATE TABLE auditoria_eventos (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      entidad VARCHAR(50) NOT NULL, -- incidente, llamada, unidad
      entidad_id UUID NOT NULL,
      accion VARCHAR(50) NOT NULL,
      usuario_id UUID REFERENCES usuarios(id),
      datos_anteriores JSONB,
      datos_nuevos JSONB,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Índices geográficos
    CREATE INDEX idx_incidentes_ubicacion ON incidentes USING GIST (ubicacion);
    CREATE INDEX idx_unidades_ubicacion ON unidades USING GIST (ubicacion_actual);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE auditoria_eventos;
    DROP TABLE vehiculos_reportados;
    DROP TABLE personas_antecedentes;
    DROP TABLE incidentes_unidades;
    DROP TABLE unidades;
    DROP TABLE incidentes;
    DROP TABLE llamadas;
    DROP TABLE tipos_incidente;
    DROP TABLE usuarios;
    DROP TABLE roles;
    -- DROP EXTENSION postgis; -- Cuidado con esto, mejor no en down
  `);
};
