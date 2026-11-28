import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  Map as MapIcon, 
  Filter, 
  Layers, 
  ShieldAlert, 
  Truck, 
  Radio, 
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { isIncidentOpen, isUnitOnline, isUnitVisibleOnMap } from '../services/mapVisibility';
import { usePresenceClock } from '../services/usePresenceClock';
import { useConfirmation } from '../context/ConfirmationContext';
import { useCAD } from '../context/CADContext';
import { TacticalMap } from '../components/maps/TacticalMap';
import { PriorityBadge, IncidentStatusBadge, UnitStatusBadge } from '../components/common/StatusBadges';
import type { Incident, Unit } from '../types/cad.types';

export const MapPage: React.FC = () => {
  const confirmAction = useConfirmation();
  const [closing, setClosing] = useState(false);
  const { incidents, units, updateIncidentStatus, deleteIncident } = useCAD();
  const navigate = useNavigate();

  const [incidentSelection, setSelectedIncident] = useState<Incident | null>(null);
  const [unitSelection, setSelectedUnit] = useState<Unit | null>(null);
  const now = usePresenceClock();
  const onlineUnits = units.filter(unit => isUnitOnline(unit, now));
  const mapUnits = onlineUnits.filter(unit => isUnitVisibleOnMap(unit, now));

  // Filtros de mapa
  const [showPolice, setShowPolice] = useState(true);
  const [showAmbulance, setShowAmbulance] = useState(true);
  const [showFire, setShowFire] = useState(true);
  const [showCriticalOnly, setShowCriticalOnly] = useState(false);

  const filteredIncidents = incidents.filter(i => {
    if (!isIncidentOpen(i)) return false;
    if (showCriticalOnly && i.prioridad !== 'CRITICA') return false;
    return true;
  });

  const filteredUnits = mapUnits.filter(u => {
    if (u.tipo === 'POLICIA' && !showPolice) return false;
    if (u.tipo === 'AMBULANCIA' && !showAmbulance) return false;
    if (u.tipo === 'BOMBEROS' && !showFire) return false;
    return true;
  });

  const selectedIncident = filteredIncidents.find(incident => incident.id === incidentSelection?.id) || null;
  const selectedUnit = filteredUnits.find(unit => unit.id === unitSelection?.id) || null;
  const mapCenter: [number, number] | null = selectedIncident?.latitud != null && selectedIncident.longitud != null
    ? [selectedIncident.latitud, selectedIncident.longitud]
    : selectedUnit?.latitud != null && selectedUnit.longitud != null
    ? [selectedUnit.latitud, selectedUnit.longitud]
    : null;

  return (
    <div className="h-[calc(100vh-6.5rem)] flex flex-col md:flex-row gap-4 overflow-hidden">
      {/* Panel Lateral Izquierdo: Filtros e Incidentes */}
      <div className="w-full md:w-96 flex flex-col gap-4 shrink-0 overflow-hidden">
        {/* Filtros de Capas Tácticas */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-400" />
              CAPAS TÁCTICAS
            </span>
            <span className="text-[10px] text-slate-500">AVL GPS CDMX</span>
          </div>

          <div className="rounded-lg border border-emerald-900/50 bg-emerald-950/20 p-2 text-emerald-300">
            <p>{onlineUnits.length} de {units.length} unidades en línea · {mapUnits.length} con GPS reciente</p>
            <p className="mt-1 text-[10px] text-slate-400">Solo se muestran conexiones recientes y ubicaciones vigentes. Los incidentes cerrados siguen en Incidentes.</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showPolice}
                onChange={(e) => setShowPolice(e.target.checked)}
                className="rounded bg-slate-950 border-slate-700 text-blue-600"
              />
              <span className="text-[11px]">Policía ({mapUnits.filter(u=>u.tipo==='POLICIA').length})</span>
            </label>

            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showAmbulance}
                onChange={(e) => setShowAmbulance(e.target.checked)}
                className="rounded bg-slate-950 border-slate-700 text-emerald-600"
              />
              <span className="text-[11px]">Ambulancias ({mapUnits.filter(u=>u.tipo==='AMBULANCIA').length})</span>
            </label>

            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showFire}
                onChange={(e) => setShowFire(e.target.checked)}
                className="rounded bg-slate-950 border-slate-700 text-orange-600"
              />
              <span className="text-[11px]">Bomberos ({mapUnits.filter(u=>u.tipo==='BOMBEROS').length})</span>
            </label>

            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showCriticalOnly}
                onChange={(e) => setShowCriticalOnly(e.target.checked)}
                className="rounded bg-slate-950 border-slate-700 text-red-600"
              />
              <span className="text-[11px] text-red-400 font-bold">Solo Críticos</span>
            </label>
          </div>
        </div>

        {/* Lista de Incidentes en Pantalla */}
        <div className="flex-1 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 font-mono text-xs">
            <span className="font-bold text-white uppercase tracking-wider">
              INCIDENTES EN RADAR ({filteredIncidents.length})
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {filteredIncidents.map((inc) => {
              const isSelected = selectedIncident?.id === inc.id;
              return (
                <div
                  key={inc.id}
                  onClick={() => {
                    setSelectedIncident(inc);
                    setSelectedUnit(null);
                  }}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-blue-950/40 border-blue-500 shadow-md shadow-blue-950/50'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-bold text-white">{inc.folio}</span>
                    <PriorityBadge priority={inc.prioridad} size="sm" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-200">{inc.tipo_incidente}</h4>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{inc.descripcion}</p>
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mt-2 pt-1 border-t border-slate-900">
                    <span>{inc.municipio}</span>
                    <span className="text-purple-400 font-bold">{inc.unidad_asignada || 'Sin unidad'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Contenedor del Mapa Táctico Principal */}
      <div className="flex-1 rounded-xl overflow-hidden border border-slate-800 flex flex-col relative">
        <TacticalMap
          incidents={filteredIncidents}
          units={filteredUnits}
          center={mapCenter}
          onSelectIncident={(inc) => {
            setSelectedIncident(inc);
            setSelectedUnit(null);
          }}
          onSelectUnit={(unit) => {
            setSelectedUnit(unit);
            setSelectedIncident(null);
          }}
          heightClass="h-full"
        />

        {/* Ficha Flotante del Incidente Seleccionado */}
        {selectedIncident && (
          <div className="absolute top-4 right-4 z-10 w-80 bg-slate-950/95 border border-slate-800 rounded-xl p-4 shadow-2xl backdrop-blur font-mono text-xs space-y-3 animate-in fade-in slide-in-from-right-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-white">{selectedIncident.folio}</span>
              <PriorityBadge priority={selectedIncident.prioridad} size="sm" />
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-slate-500 uppercase">TIPO / MOTIVO</span>
              <p className="text-white font-bold">{selectedIncident.tipo_incidente}</p>
              <p className="text-slate-300 font-sans text-xs line-clamp-3">{selectedIncident.descripcion}</p>
            </div>

            <div className="p-2.5 rounded bg-slate-900 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 uppercase block">DESPACHO</span>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Unidad:</span>
                <span className="text-purple-400 font-bold">{selectedIncident.unidad_asignada || 'Pendiente'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Estado:</span>
                <IncidentStatusBadge status={selectedIncident.estado} />
              </div>
            </div>

            <button
              onClick={() => navigate(`/incidents/${selectedIncident.id}`)}
              className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>VER INCIDENTE COMPLETO</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {!['RESUELTO', 'CANCELADO'].includes(selectedIncident.estado) && (
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-900">
                <button
                  disabled={closing}
                  onClick={async () => {
                    if (closing || !await confirmAction({ title: 'Resolver incidente', message: `${selectedIncident.folio} se marcará como resuelto, saldrá del mapa y sus unidades quedarán liberadas. Podrás consultarlo en Incidentes.`, confirmLabel: 'Resolver incidente', tone: 'success' })) return;
                    setClosing(true);
                    try { await updateIncidentStatus(selectedIncident.id, 'RESUELTO'); } finally { setClosing(false); }
                  }}
                  className="py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[11px] transition-colors"
                >
                  RESOLVER
                </button>
                <button
                  disabled={closing}
                  onClick={async () => {
                    if (closing || !await confirmAction({ title: 'Cancelar incidente', message: `${selectedIncident.folio} se cancelará, saldrá del mapa y sus unidades quedarán liberadas. Su historial se conservará.`, confirmLabel: 'Cancelar incidente', tone: 'danger' })) return;
                    setClosing(true);
                    try { await deleteIncident(selectedIncident.id); } finally { setClosing(false); }
                  }}
                  className="py-2 rounded-lg border border-red-900/60 text-red-400 hover:bg-red-950/40 font-bold text-[11px] transition-colors"
                >
                  CANCELAR
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
