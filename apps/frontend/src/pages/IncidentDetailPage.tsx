import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, NavLink } from 'react-router-dom';
import { 
  ArrowLeft, 
  MapPin, 
  Phone, 
  User, 
  Clock, 
  Truck, 
  ShieldAlert, 
  FileText, 
  Send, 
  CheckCircle2, 
  Radio, 
  AlertTriangle,
  Trash2
} from 'lucide-react';
import { useConfirmation } from '../context/ConfirmationContext';
import { useCAD } from '../context/CADContext';
import { useAuth } from '../context/AuthContext';
import { PriorityBadge, IncidentStatusBadge, UnitStatusBadge } from '../components/common/StatusBadges';
import { IncidentTimeline } from '../components/incidents/IncidentTimeline';
import { TacticalMap } from '../components/maps/TacticalMap';
import type { IncidentStatus, Incident, Unit } from '../types/cad.types';

export const IncidentDetailPage: React.FC = () => {
  const confirmAction = useConfirmation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { 
    incidents, 
    units, 
    updateIncidentStatus, 
    assignUnitToIncident, 
    releaseUnitFromIncident,
    addIncidentNote,
    deleteIncident
  } = useCAD();

  const incident = incidents.find(i => i.id === id);

  const [newNote, setNewNote] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [dispatchable, setDispatchable] = useState<Unit[]>([]);
  const { token } = useAuth();
  const { syncVersion } = useCAD();

  // RF-16: unidades despachables ordenadas por cercanía al incidente
  useEffect(() => {
    if (!id || !token) return;
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    fetch(`${apiUrl}/api/units/dispatchable/${id}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.ok ? res.json() : [])
      .then(setDispatchable)
      .catch(() => setDispatchable([]));
  }, [id, token, syncVersion]);

  if (!incident) {
    return (
      <div className="p-8 text-center font-mono space-y-4">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
        <h2 className="text-xl font-bold text-white">INCIDENTE NO ENCONTRADO</h2>
        <p className="text-xs text-slate-400">El folio solicitado no existe o fue retirado del sistema.</p>
        <button
          onClick={() => navigate('/incidents')}
          className="px-4 py-2 rounded-lg bg-slate-800 text-white font-mono text-xs"
        >
          Volver a Lista de Incidentes
        </button>
      </div>
    );
  }

  const availableUnits = dispatchable.length > 0 ? dispatchable : units.filter(u => u.estado === 'DISPONIBLE');

  const handleStatusChange = (newStatus: IncidentStatus) => {
    updateIncidentStatus(incident.id, newStatus);
  };

  const handleAssignUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUnitId) return;
    if (!await assignUnitToIncident(incident.id, selectedUnitId)) return;
    setSelectedUnitId('');
  };

  const handleReleaseUnit = () => {
    if (incident.unidad_id) {
      releaseUnitFromIncident(incident.id, incident.unidad_id);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    if (!await addIncidentNote(incident.id, newNote.trim())) return;
    setNewNote('');
  };

  const handleDelete = async () => {
    if (await confirmAction({ title: 'Cancelar incidente', message: `Se cancelará ${incident.folio} y se liberarán sus unidades. El historial se conservará.`, confirmLabel: 'Cancelar incidente', tone: 'danger' })) {
      if (!await deleteIncident(incident.id)) return;
      navigate('/incidents');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar de Navegación del Incidente */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/incidents')}
            className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 flex items-center justify-center transition-colors"
            title="Volver"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-mono text-xl font-bold text-white">
                FOLIO {incident.folio}
              </h1>
              <PriorityBadge priority={incident.prioridad} />
              <IncidentStatusBadge status={incident.estado} />
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Tipo: {incident.tipo_incidente} • Creado el {new Date(incident.created_at).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Acciones Rápidas de Cambio de Estado y Eliminar */}
        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 mr-1">ESTADO:</span>
            <select
              value={incident.estado}
              onChange={(e) => handleStatusChange(e.target.value as IncidentStatus)}
              className="bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
            >
              <option value="CREADO">CREADO</option>
              <option value="OPERADOR_ASIGNADO">OPERADOR ASIGNADO</option>
              <option value="UNIDAD_ASIGNADA">UNIDAD ASIGNADA</option>
              <option value="EN_CAMINO">EN CAMINO (Código 3)</option>
              <option value="EN_SITIO">EN SITIO</option>
              <option value="RESUELTO">RESUELTO</option>
              <option value="CANCELADO">CANCELADO</option>
            </select>
          </div>

          <button
            onClick={handleDelete}
            title="Cancelar incidente"
            className="p-2 rounded-lg bg-red-950/40 border border-red-900/50 hover:bg-red-900/50 text-red-400 hover:text-red-300 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna Izquierda / Central: Datos y Mapa (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Tarjeta de Información General */}
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="font-mono text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4" />
              <span>DESCRIPCIÓN OPERATIVA DEL SUCESO</span>
            </h3>
            
            <p className="text-sm text-slate-200 leading-relaxed font-sans bg-slate-950 p-4 rounded-lg border border-slate-800/80">
              {incident.descripcion}
            </p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 font-mono text-xs">
              <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">CIUDADANO</span>
                <span className="text-white font-bold">{incident.nombre_ciudadano || 'Anónimo'}</span>
              </div>
              <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">TELÉFONO</span>
                <span className="text-emerald-400 font-bold">{incident.numero_telefono || 'No reg.'}</span>
              </div>
              <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">OPERADOR CAD</span>
                <span className="text-white font-bold">{incident.operador_nombre || 'Operador 1001'}</span>
              </div>
              <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">UNIDAD DESPACHADA</span>
                <span className="text-purple-400 font-bold">{incident.unidad_asignada || 'Sin asignar'}</span>
              </div>
            </div>
          </div>

          {/* Ubicación y Mapa Táctico */}
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <MapPin className="w-4 h-4 text-red-500" />
                <span>UBICACIÓN GEOREFERENCIADA</span>
              </h3>
              <span className="font-mono text-xs text-slate-400">
                {incident.municipio}, Col. {incident.colonia || 'S/N'}
              </span>
            </div>

            <div className="text-xs font-mono text-slate-300 p-3 rounded-lg bg-slate-950 border border-slate-800">
              <p><strong className="text-slate-500">Dirección:</strong> {incident.calle} {incident.numero}</p>
              {incident.referencias && (
                <p className="mt-1"><strong className="text-slate-500">Referencias:</strong> {incident.referencias}</p>
              )}
            </div>

            <div className="h-72 rounded-xl overflow-hidden border border-slate-800 shadow-inner">
              <TacticalMap 
                incidents={[incident]} 
                units={units}
                center={[incident.latitud || 19.4326, incident.longitud || -99.1332]}
              />
            </div>
          </div>

          {/* Notas de Operador y Bitácora */}
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="font-mono text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400" />
              <span>BITÁCORA Y NOTAS DE CAMPO</span>
            </h3>

            <div className="space-y-2">
              {incident.notas && incident.notas.length > 0 ? (
                incident.notas.map((nota, idx) => (
                  <div key={idx} className="p-2.5 rounded bg-slate-950 border border-slate-800 text-xs font-sans text-slate-300">
                    {nota}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-600 font-mono">Sin notas adicionales.</p>
              )}
            </div>

            <form onSubmit={handleAddNote} className="flex gap-2">
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Agregar nota de supervisión o reporte policial..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-sans focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Agregar Nota</span>
              </button>
            </form>
          </div>
        </div>

        {/* Columna Derecha: Timeline y Despacho de Unidades (1 col) */}
        <div className="space-y-6">
          {/* Despacho de Unidad Inmediato */}
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="font-mono text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Truck className="w-4 h-4 text-purple-400" />
              <span>DESPACHO DE UNIDAD</span>
            </h3>

            {incident.unidad_asignada ? (
              <div className="p-3.5 rounded-lg bg-purple-950/30 border border-purple-500/40 text-xs font-mono space-y-3">
                <div>
                  <span className="text-purple-300 font-bold block text-sm">
                    UNIDAD {incident.unidad_asignada} EN SERVICIO
                  </span>
                  <span className="text-slate-400 block text-[11px]">
                    Unidad enlazada a la orden de despacho CAD.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleReleaseUnit}
                  className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Liberar Unidad (A Disponible)</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleAssignUnit} className="space-y-3 font-mono text-xs">
                <div>
                  <label className="block text-slate-400 text-[11px] mb-1">
                    SELECCIONAR UNIDAD DISPONIBLE:
                  </label>
                  <select
                    value={selectedUnitId}
                    onChange={(e) => setSelectedUnitId(e.target.value)}
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                  >
                    <option value="">-- Seleccionar --</option>
                    {availableUnits.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.codigo} ({u.tipo}) - {u.vehiculo}
                        {u.distancia_m != null ? ` — ${u.distancia_m >= 1000 ? `${(u.distancia_m / 1000).toFixed(1)} km` : `${u.distancia_m} m`}` : ' — sin GPS'}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={!selectedUnitId}
                  className="w-full py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono font-bold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-40"
                >
                  <Truck className="w-4 h-4" />
                  <span>DESPACHAR UNIDAD</span>
                </button>
              </form>
            )}
          </div>

          {/* Línea de Tiempo del Incidente */}
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
            <h3 className="font-mono text-xs font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" />
              <span>CICLO DE VIDA CAD</span>
            </h3>
            
            <IncidentTimeline 
              timeline={incident.timeline} 
              currentStatus={incident.estado} 
            />
          </div>
        </div>
      </div>
    </div>
  );
};
