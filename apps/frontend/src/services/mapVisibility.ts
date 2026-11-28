import type { Incident, Unit } from '../types/cad.types';

export const isIncidentOpen = (incident: Pick<Incident, 'estado'>) =>
  !['RESUELTO', 'FINALIZADO', 'CANCELADO', 'CLOSED', 'RESOLVED'].includes(String(incident.estado).toUpperCase());

export function withPresenceDeadlines(unit: Unit, receivedAt = Date.now()): Unit {
  const verified = Date.parse(unit.presencia_verificada_en || '');
  const deadline = (timestamp: string | null | undefined, ttl: number) => {
    const elapsed = verified - Date.parse(timestamp || '');
    return Number.isFinite(elapsed) ? receivedAt + Math.max(0, Math.min(ttl, ttl - elapsed)) : 0;
  };
  return { ...unit, presencia_hasta: deadline(unit.ultima_conexion, 90000), gps_hasta: deadline(unit.ultima_ubicacion, 120000) };
}

export const isUnitOnline = (unit: Unit, now = Date.now()) =>
  unit.en_linea === true && (unit.presencia_hasta || 0) > now;

export const isUnitVisibleOnMap = (unit: Unit, now = Date.now()) =>
  isUnitOnline(unit, now) && unit.gps_reciente === true && (unit.gps_hasta || 0) > now &&
  typeof unit.latitud === 'number' && Number.isFinite(unit.latitud) && Math.abs(unit.latitud) <= 90 &&
  typeof unit.longitud === 'number' && Number.isFinite(unit.longitud) && Math.abs(unit.longitud) <= 180;
