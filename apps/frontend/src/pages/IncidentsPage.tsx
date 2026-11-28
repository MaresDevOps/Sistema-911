import React, { useState } from 'react';
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  AlertTriangle, 
  Search, 
  Filter, 
  PlusCircle, 
  Eye, 
  Download,
  Calendar,
  ShieldAlert,
  Trash2,
  FileSpreadsheet
} from 'lucide-react';
import { useConfirmation } from '../context/ConfirmationContext';
import { useCAD } from '../context/CADContext';
import { PriorityBadge, IncidentStatusBadge } from '../components/common/StatusBadges';
import { IncidentForm } from '../components/incidents/IncidentForm';
import type { IncidentCategory, IncidentPriority, IncidentStatus } from '../types/cad.types';

export const IncidentsPage: React.FC = () => {
  const confirmAction = useConfirmation();
  const [cancelling, setCancelling] = useState<string | null>(null);
  const { incidents, updateIncidentStatus, deleteIncident, showToast } = useCAD();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Control de formulario modal/panel
  const isCreating = searchParams.get('new') === 'true';

  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('TODOS');
  const [filterPriority, setFilterPriority] = useState<string>('TODAS');
  const [filterStatus, setFilterStatus] = useState<string>('TODOS');
  const [filterDate, setFilterDate] = useState<string>('');

  const filteredIncidents = incidents.filter(inc => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      inc.folio.toLowerCase().includes(term) ||
      inc.descripcion.toLowerCase().includes(term) ||
      (inc.calle && inc.calle.toLowerCase().includes(term)) ||
      (inc.numero && inc.numero.toLowerCase().includes(term)) ||
      (inc.referencias && inc.referencias.toLowerCase().includes(term)) ||
      (inc.colonia && inc.colonia.toLowerCase().includes(term)) ||
      (inc.numero_telefono && inc.numero_telefono.includes(searchTerm));

    const matchesType = filterType === 'TODOS' || inc.tipo_incidente === filterType;
    const matchesPriority = filterPriority === 'TODAS' || inc.prioridad === filterPriority;
    const matchesStatus = filterStatus === 'TODOS' || inc.estado === filterStatus;
    const matchesDate = !filterDate ||
      new Date(inc.created_at).toLocaleDateString('en-CA') === filterDate;

    return matchesSearch && matchesType && matchesPriority && matchesStatus && matchesDate;
  });

  // Exportar a CSV
  const handleExportCSV = () => {
    if (filteredIncidents.length === 0) {
      showToast('No hay incidentes para exportar', 'warning');
      return;
    }

    const headers = ['Folio', 'Fecha_Hora', 'Tipo', 'Prioridad', 'Estado', 'Telefono', 'Ciudadano', 'Direccion', 'Municipio', 'Unidad_Asignada', 'Operador'];
    const rows = filteredIncidents.map(inc => [
      `"${inc.folio}"`,
      `"${inc.created_at}"`,
      `"${inc.tipo_incidente}"`,
      `"${inc.prioridad}"`,
      `"${inc.estado}"`,
      `"${inc.numero_telefono || ''}"`,
      `"${inc.nombre_ciudadano || ''}"`,
      `"${(inc.calle || '') + ' ' + (inc.numero || '') + ' ' + (inc.colonia || '')}"`,
      `"${inc.municipio || ''}"`,
      `"${inc.unidad_asignada || ''}"`,
      `"${inc.operador_nombre || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `reporte_incidentes_911_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Reporte CSV descargado con éxito', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header y Acciones */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="font-mono text-xl md:text-2xl font-black text-white tracking-wide flex items-center gap-2.5">
            <AlertTriangle className="w-6 h-6 text-amber-500" />
            <span>INCIDENTES DE EMERGENCIA (CAD)</span>
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Registro, tipificación, geocodificación y seguimiento de eventos 911 en tiempo real
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white font-mono text-xs font-bold flex items-center gap-2 transition-all"
            title="Exportar listado a archivo CSV"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">EXPORTAR CSV</span>
          </button>

          <button
            onClick={() => setSearchParams(isCreating ? {} : { new: 'true' })}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-950/40 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{isCreating ? 'CERRAR FORMULARIO' : 'NUEVO INCIDENTE'}</span>
          </button>
        </div>
      </div>

      {/* Modal / Panel para Crear Incidente */}
      {isCreating && (
        <div className="animate-in fade-in slide-in-from-top-4 duration-200">
          <IncidentForm
            onSuccess={() => setSearchParams({})}
            onCancel={() => setSearchParams({})}
          />
        </div>
      )}

      {/* Barra de Filtros y Búsqueda */}
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 font-mono text-xs">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {/* Búsqueda por folio o palabra clave */}
          <div className="relative md:col-span-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar folio, calle o teléfono..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Filtro por Tipo */}
          <div>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="TODOS">Todos los Tipos</option>
              <option value="ROBO">Robo</option>
              <option value="EMERGENCIA_MEDICA">Urgencia Médica</option>
              <option value="INCENDIO">Incendio</option>
              <option value="ACCIDENTE">Accidente Vial</option>
              <option value="PROTECCION_CIVIL">Protección Civil</option>
              <option value="VIOLENCIA">Violencia Civil</option>
            </select>
          </div>

          {/* Filtro por Prioridad */}
          <div>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="TODAS">Todas las Prioridades</option>
              <option value="CRITICA">CRÍTICA (Código Rojo)</option>
              <option value="ALTA">ALTA</option>
              <option value="MEDIA">MEDIA</option>
              <option value="BAJA">BAJA</option>
            </select>
          </div>

          {/* Filtro por Estado */}
          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="TODOS">Todos los Estados</option>
              <option value="CREADO">CREADO</option>
              <option value="UNIDAD_ASIGNADA">UNIDAD ASIGNADA</option>
              <option value="EN_CAMINO">EN CAMINO</option>
              <option value="EN_SITIO">EN SITIO</option>
              <option value="RESUELTO">RESUELTO</option>
              <option value="CANCELADO">CANCELADO</option>
            </select>
          </div>

          {/* Filtro por Fecha */}
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500 pointer-events-none" />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500 [color-scheme:dark]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-slate-400 text-[11px] pt-1">
          <span>Mostrando {filteredIncidents.length} de {incidents.length} incidentes registrados</span>
          {(searchTerm || filterType !== 'TODOS' || filterPriority !== 'TODAS' || filterStatus !== 'TODOS' || filterDate) && (
            <button
              onClick={() => {
                setSearchTerm('');
                setFilterType('TODOS');
                setFilterPriority('TODAS');
                setFilterStatus('TODOS');
                setFilterDate('');
              }}
              className="text-blue-400 hover:text-blue-300 underline"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Tabla Profesional de Incidentes */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Folio</th>
                <th className="py-3 px-4">Fecha/Hora</th>
                <th className="py-3 px-4">Tipo</th>
                <th className="py-3 px-4">Prioridad</th>
                <th className="py-3 px-4">Ubicación</th>
                <th className="py-3 px-4">Operador</th>
                <th className="py-3 px-4">Estado CAD</th>
                <th className="py-3 px-4">Unidad</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredIncidents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500 font-sans">
                    No se encontraron incidentes con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filteredIncidents.map((inc) => (
                  <tr 
                    key={inc.id}
                    className="hover:bg-slate-800/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-bold text-blue-400">
                      <NavLink to={`/incidents/${inc.id}`} className="hover:underline">
                        {inc.folio}
                      </NavLink>
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      <div>{new Date(inc.created_at).toLocaleDateString()}</div>
                      <div className="text-[10px] text-slate-500">{new Date(inc.created_at).toLocaleTimeString()}</div>
                    </td>
                    <td className="py-3 px-4 text-white font-sans font-medium">{inc.tipo_incidente}</td>
                    <td className="py-3 px-4">
                      <PriorityBadge priority={inc.prioridad} size="sm" />
                    </td>
                    <td className="py-3 px-4 text-slate-300 font-sans max-w-[180px] truncate">
                      {inc.calle ? `${inc.calle} #${inc.numero}, ` : ''}{inc.colonia ? `${inc.colonia}, ` : ''}{inc.municipio}
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {inc.operador_nombre || 'Operador 1001'}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={inc.estado}
                        onChange={(e) => updateIncidentStatus(inc.id, e.target.value as IncidentStatus)}
                        className="bg-slate-950 border border-slate-700 text-xs font-mono font-bold rounded px-2 py-1 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="CREADO">CREADO</option>
                        <option value="OPERADOR_ASIGNADO">OPERADOR ASIGNADO</option>
                        <option value="UNIDAD_ASIGNADA">UNIDAD ASIGNADA</option>
                        <option value="EN_CAMINO">EN CAMINO</option>
                        <option value="EN_SITIO">EN SITIO</option>
                        <option value="RESUELTO">RESUELTO</option>
                        <option value="CANCELADO">CANCELADO</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-purple-300 font-bold">
                      {inc.unidad_asignada || <span className="text-slate-600 font-normal">Sin unidad</span>}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <NavLink
                          to={`/incidents/${inc.id}`}
                          className="p-1.5 rounded bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-400 inline-flex transition-colors"
                          title="Ver Ficha Detallada"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </NavLink>
                        <button
                          disabled={cancelling !== null || ['RESUELTO', 'CANCELADO'].includes(inc.estado)}
                          onClick={async () => {
                            if (cancelling || !await confirmAction({ title: 'Cancelar incidente', message: `Se cancelará ${inc.folio} y se liberarán sus unidades. Su historial se conservará.`, confirmLabel: 'Cancelar incidente', tone: 'danger' })) return;
                            setCancelling(inc.id);
                            try { await deleteIncident(inc.id); } finally { setCancelling(null); }
                          }}
                          className="p-1.5 rounded bg-slate-800 hover:bg-red-600 hover:text-white text-slate-400 inline-flex transition-colors"
                          title="Cancelar incidente"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
