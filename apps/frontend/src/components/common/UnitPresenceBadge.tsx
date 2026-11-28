import type { Unit } from '../../types/cad.types';
import { isUnitOnline, isUnitVisibleOnMap } from '../../services/mapVisibility';

export function UnitPresenceBadge({ unit, now = Date.now() }: { unit: Unit; now?: number }) {
  const online = isUnitOnline(unit, now);
  return <div className="space-y-1 text-[10px]">
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 font-semibold ${online ? 'border-emerald-700/50 bg-emerald-950/50 text-emerald-300' : 'border-slate-700 bg-slate-950 text-slate-400'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${online ? 'bg-emerald-400' : 'bg-slate-500'}`} />
      {online ? 'EN LÍNEA' : 'SIN CONEXIÓN'}
    </span>
    <p className="text-slate-400">{online ? (isUnitVisibleOnMap(unit, now) ? 'GPS reciente' : 'Sin GPS reciente · fuera del mapa') : (unit.ultima_conexion ? `Último contacto: ${new Date(unit.ultima_conexion).toLocaleString('es-MX')}` : 'Sin actividad autenticada')}</p>
  </div>;
}
