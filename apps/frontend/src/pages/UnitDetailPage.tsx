import { useConfirmation } from '../context/ConfirmationContext';
import { UnitPresenceBadge } from '../components/common/UnitPresenceBadge';
import { usePresenceClock } from '../services/usePresenceClock';
import { useAuth } from '../context/AuthContext';
import React from 'react';
import { useParams, useNavigate, NavLink } from 'react-router-dom';
import { 
  ArrowLeft, 
  Truck, 
  MapPin, 
  ShieldAlert, 
  Clock, 
  Users, 
  FileText 
} from 'lucide-react';
import { useCAD } from '../context/CADContext';
import { UnitStatusBadge } from '../components/common/StatusBadges';
import { TacticalMap } from '../components/maps/TacticalMap';
import type { UnitStatus } from '../types/cad.types';

export const UnitDetailPage: React.FC = () => {
  const confirmAction = useConfirmation();
  const now = usePresenceClock();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { units, updateUnitStatus, deleteUnit } = useCAD();

  const { user } = useAuth();
  const canManage = ['ADMIN','SUPERVISOR'].includes(user?.role || '');
  const unit = units.find(u => u.id === id);

  if (!unit) {
    return (
      <div className="p-8 text-center font-mono">
        <h2 className="text-xl font-bold text-white">UNIDAD NO ENCONTRADA</h2>
        <button
          onClick={() => navigate('/units')}
          className="mt-4 px-4 py-2 rounded bg-slate-800 text-white font-mono text-xs"
        >
          Volver a Unidades
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap gap-4 items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/units')}
            className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-mono text-xl font-bold text-white">
                UNIDAD {unit.codigo}
              </h1>
              <UnitStatusBadge status={unit.estado} />
              <UnitPresenceBadge unit={unit} now={now} />
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Tipo: {unit.tipo} • Placa: {unit.placa} • {unit.vehiculo}
            </p>
          </div>
        </div>

        {canManage && <div className="flex flex-wrap gap-2"><NavLink to={`/units?edit=${unit.id}`} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-blue-300">Editar unidad</NavLink><button disabled={!!unit.incidente_id} onClick={async()=>{if(await confirmAction({title:'Retirar unidad',message:`${unit.codigo} se retirará del catálogo. Su historial se conservará.`,confirmLabel:'Retirar unidad',tone:'danger'}) && await deleteUnit(unit.id))navigate('/units');}} className="rounded-lg border border-red-900/50 px-3 py-2 text-xs text-red-400 disabled:opacity-30">Eliminar unidad</button></div>}
        {/* Selector de Estado */}
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-slate-400">CAMBIAR ESTADO:</span>
          <select
            value={unit.estado}
            onChange={(e) => updateUnitStatus(unit.id, e.target.value as UnitStatus)}
            className="bg-slate-900 border border-slate-700 text-white rounded px-3 py-1.5 font-bold"
          >
            <option value="DISPONIBLE">DISPONIBLE</option>
            <option value="ASIGNADA">ASIGNADA</option>
            <option value="EN_CAMINO">EN CAMINO</option>
            <option value="EN_SITIO">EN SITIO</option>
            <option value="FUERA_DE_SERVICIO">FUERA DE SERVICIO</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Ficha Técnica */}
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="font-mono text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
              <Truck className="w-4 h-4" />
              <span>DATOS DEL RECURSO MÓVIL</span>
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs">
              <div className="p-3 rounded bg-slate-950 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">VEHÍCULO</span>
                <span className="text-white font-bold">{unit.vehiculo}</span>
              </div>
              <div className="p-3 rounded bg-slate-950 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">MATRÍCULA</span>
                <span className="text-white font-bold">{unit.placa}</span>
              </div>
              <div className="p-3 rounded bg-slate-950 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">PERSONAL</span>
                <span className="text-white font-bold">{unit.personal.join(', ')}</span>
              </div>
              <div className="p-3 rounded bg-slate-950 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">INCIDENTE ACTUAL</span>
                <span className="text-blue-400 font-bold">{unit.incidente_asignado || 'Ninguno'}</span>
              </div>
            </div>
          </div>

          {/* Incidente Asignado (RF-18) */}
          {unit.incidente_detalle && unit.incidente_id && (
            <div className="p-5 rounded-xl bg-slate-900 border border-purple-500/40 space-y-4">
              <h3 className="font-mono text-xs font-bold text-purple-300 uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                <span>INCIDENTE ASIGNADO EN CURSO</span>
              </h3>

              <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between">
                  <NavLink
                    to={`/incidents/${unit.incidente_id}`}
                    className="text-blue-400 font-bold text-sm hover:underline"
                  >
                    FOLIO {unit.incidente_detalle.folio}
                  </NavLink>
                  <span className="text-amber-400 font-bold">{unit.incidente_detalle.prioridad}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-300">
                  <span><span className="text-slate-500">TIPO:</span> {unit.incidente_detalle.tipo_incidente}</span>
                  <span><span className="text-slate-500">ESTADO:</span> {unit.incidente_detalle.estado}</span>
                  <span className="col-span-2"><span className="text-slate-500">DIRECCIÓN:</span> {unit.incidente_detalle.direccion || '—'}, {unit.incidente_detalle.municipio || ''}</span>
                  <span><span className="text-slate-500">TELÉFONO:</span> {unit.incidente_detalle.telefono || '—'}</span>
                  <span><span className="text-slate-500">CIUDADANO:</span> {unit.incidente_detalle.ciudadano || '—'}</span>
                </div>
                {unit.incidente_detalle.descripcion && (
                  <p className="text-slate-400 font-sans text-xs leading-relaxed border-t border-slate-800 pt-2">
                    {unit.incidente_detalle.descripcion}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Posición GPS en Mapa */}
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <MapPin className="w-4 h-4 text-purple-400" />
                POSICIÓN AVL EN TIEMPO REAL
              </span>
              <span className="text-slate-400">{new Date(unit.ultima_actualizacion).toLocaleString('es-MX')}</span>
            </div>

            <div className="h-72 w-full">
              {unit.latitud == null && <p className="text-xs text-slate-500">Sin coordenadas registradas.</p>}
              <TacticalMap
                units={[unit]}
                center={unit.latitud != null && unit.longitud != null ? [unit.latitud, unit.longitud] : undefined}
                heightClass="h-72"
              />
            </div>
          </div>
        </div>

        {/* Historial de Asignaciones */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="font-mono text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-400" />
            <span>HISTORIAL DE ASIGNACIONES</span>
          </h3>

          <div className="space-y-3 font-mono text-xs">
            {unit.historial_asignaciones && unit.historial_asignaciones.length > 0 ? (
              unit.historial_asignaciones.map((h, i) => (
                <div key={i} className="p-3 rounded bg-slate-950 border border-slate-800/80 space-y-1">
                  <div className="flex items-center justify-between text-blue-400 font-bold">
                    <span>{h.folio}</span>
                    <span className="text-[10px] text-slate-500">{new Date(h.fecha).toLocaleString('es-MX')}</span>
                  </div>
                  <p className="text-slate-300 text-xs font-sans">{h.resultado}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 italic">Sin asignaciones previas en este turno.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

