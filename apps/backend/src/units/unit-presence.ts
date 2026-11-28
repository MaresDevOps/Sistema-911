import { DataSource } from 'typeorm';

export const UNIT_ONLINE_SECONDS = 90;
export const UNIT_GPS_SECONDS = 120;

export async function recordUnitActivity(database: Pick<DataSource, 'query'>, unidadId: string, userId: string, location = false) {
  await database.query(
    `UPDATE unidades u SET ultimo_contacto_at=clock_timestamp(),
       ultima_ubicacion_at=CASE WHEN $3::boolean THEN clock_timestamp() ELSE ultima_ubicacion_at END
     WHERE u.id=$1 AND u.eliminado_at IS NULL AND EXISTS (
       SELECT 1 FROM usuarios usr JOIN roles r ON r.id=usr.rol_id
       WHERE usr.id=$2 AND usr.unidad_id=u.id AND usr.activo=true AND lower(r.nombre) IN ('unidad','unit'))`,
    [unidadId, userId, location],
  );
}
