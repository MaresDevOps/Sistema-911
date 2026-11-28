import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  PhoneCall, 
  AlertTriangle, 
  Users, 
  Truck, 
  Clock, 
  ShieldAlert, 
  Activity, 
  ArrowUpRight, 
  MapPin, 
  BarChart3, 
  Server,
  PlusCircle
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { isIncidentOpen, isUnitOnline } from '../services/mapVisibility';
import { usePresenceClock } from '../services/usePresenceClock';
import { useCAD } from '../context/CADContext';
import { useAuth } from '../context/AuthContext';
import { PriorityBadge, IncidentStatusBadge, CallStatusBadge, UnitStatusBadge } from '../components/common/StatusBadges';
import { TacticalMap } from '../components/maps/TacticalMap';
import { ActiveCallPanel } from '../components/calls/ActiveCallPanel';

interface ReportSummary {
  incidentes_por_categoria: { codigo: string; nombre: string; total: number }[];
  llamadas_por_hora: { hora: string; total: number }[];
}

const CATEGORY_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#3b82f6', '#8b5cf6', '#10b981', '#ec4899', '#64748b'];

export const DashboardPage: React.FC = () => {
  const {
    incidents,
    units,
    operators,
    callsHistory,
    activeCall,
    systemHealth,
    syncVersion
  } = useCAD();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<ReportSummary | null>(null);

  const loadSummary = useCallback(async () => {
    if (!token) return;
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const response = await fetch(`${apiUrl}/api/reports/summary`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) setSummary(await response.json());
    } catch { /* Las gráficas se reintentan con el siguiente evento */ }
  }, [token]);

  useEffect(() => { void loadSummary(); }, [loadSummary, syncVersion]);

  const categoryStats = useMemo(() =>
    (summary?.incidentes_por_categoria || []).map((row, index) => ({
      name: row.codigo,
      count: row.total,
      fill: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    })), [summary]);

  const hourlyStats = useMemo(() =>
    (summary?.llamadas_por_hora || []).map(row => ({
      hora: `${String(new Date(row.hora).getHours()).padStart(2, '0')}:00`,
      llamadas: row.total,
    })), [summary]);

  // Métricas Clave Solicitadas
  const activeCallsCount = activeCall ? 1 : 0;
  const openIncidents = incidents.filter(isIncidentOpen);
  const openIncidentsCount = openIncidents.length;
  const now = usePresenceClock();
  const onlineUnitsCount = units.filter(unit => isUnitOnline(unit, now)).length;
  const availableOperatorsCount = operators.filter(o => o.estado === 'DISPONIBLE').length;
  const availableUnitsCount = units.filter(u => u.estado === 'DISPONIBLE').length;

  return (
    <div className="space-y-6">
      {/* Banner de Módulo / Modo Operativo */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="font-mono text-xl md:text-2xl font-black text-white tracking-wide flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-blue-500" />
            <span>CENTRO DE CONTROL Y OPERACIONES 911</span>
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Monitoreo en tiempo real • Despacho CAD asistido por Asterisk 22 y WebSockets
          </p>
        </div>

        <div className="flex items-center gap-3">
          <NavLink
            to="/incidents?new=true"
            className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-950/40 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>NUEVO INCIDENTE</span>
          </NavLink>
        </div>
      </div>

      {/* Si hay una llamada activa en curso, mostrar el panel prioritario arriba */}
      {activeCall && (
        <ActiveCallPanel onOpenIncidentForm={() => navigate('/incidents?new=true')} />
      )}

      {/* TARJETAS PRINCIPALES DE METRICAS OPERATIVAS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Llamadas Activas */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
              LLAMADAS ACTIVAS
            </span>
            <span className="font-mono text-3xl font-black text-white block mt-1">
              {activeCallsCount}
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {systemHealth.sip === 'REGISTRADO' ? 'Líneas SIP Conectadas' : 'SIP: Modo desarrollo'}
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <PhoneCall className="w-6 h-6" />
          </div>
        </div>

        {/* Incidentes Abiertos */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
              INCIDENTES ABIERTOS
            </span>
            <span className="font-mono text-3xl font-black text-amber-400 block mt-1">
              {openIncidentsCount}
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              En atención o despacho
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* Operadores Disponibles */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
              OPERADORES DISPONIBLES
            </span>
            <span className="font-mono text-3xl font-black text-blue-400 block mt-1">
              {availableOperatorsCount} <span className="text-sm text-slate-500 font-normal">/ {operators.length}</span>
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              Estaciones activas
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* Unidades Disponibles */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
              UNIDADES DISPONIBLES
            </span>
            <span className="font-mono text-3xl font-black text-purple-400 block mt-1">
              {availableUnitsCount} <span className="text-sm text-slate-500 font-normal">/ {units.length}</span>
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {onlineUnitsCount} en línea · {units.length - onlineUnitsCount} sin conexión
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Truck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* FILA 2: MAPA TÁCTICO RESUMIDO + GRÁFICAS RECHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Mapa Operativo Pequeño */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-400" />
              <h3 className="font-mono text-sm font-bold text-white uppercase tracking-wider">
                PANORAMA GEOESPACIAL DE INCIDENTES
              </h3>
            </div>
            <NavLink
              to="/map"
              className="text-xs font-mono text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
            >
              <span>Ver Mapa Completo</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </NavLink>
          </div>
          
          <div className="flex-1 h-72">
            <TacticalMap 
              incidents={incidents} 
              units={units} 
              heightClass="h-72" 
              onSelectIncident={(inc) => navigate(`/incidents/${inc.id}`)}
            />
          </div>
        </div>

        {/* Gráfica de Incidentes por Categoría */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-mono text-xs font-bold text-white uppercase tracking-wider">
              INCIDENTES POR CATEGORÍA
            </h3>
            <span className="text-[10px] font-mono text-slate-500">Turno Actual</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="count"
                >
                  {categoryStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#090d16', borderColor: '#1e293b', borderRadius: '8px', fontSize: '11px', fontFamily: 'monospace' }}
                  itemStyle={{ color: '#ffffff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1 font-mono text-[11px] pt-2 border-t border-slate-800/80">
            {categoryStats.slice(0, 3).map((item) => (
              <div key={item.name} className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.fill }}></span>
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="font-bold">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FILA 3: TABLA INCIDENTES ACTIVOS + LLAMADAS RECIENTES */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel de Incidentes Activos */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <h3 className="font-mono text-sm font-bold text-white uppercase tracking-wider">
                INCIDENTES ACTIVOS EN SEGUIMIENTO
              </h3>
            </div>
            <NavLink
              to="/incidents"
              className="text-xs font-mono text-blue-400 hover:text-blue-300 flex items-center gap-1"
            >
              <span>Ver Todos ({incidents.length})</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </NavLink>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Folio</th>
                  <th className="py-2.5 px-3">Tipo</th>
                  <th className="py-2.5 px-3">Prioridad</th>
                  <th className="py-2.5 px-3">Ubicación</th>
                  <th className="py-2.5 px-3">Estado</th>
                  <th className="py-2.5 px-3">Unidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {openIncidents.slice(0, 5).map((inc) => (
                  <tr 
                    key={inc.id}
                    onClick={() => navigate(`/incidents/${inc.id}`)}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3 font-bold text-blue-400">{inc.folio}</td>
                    <td className="py-2.5 px-3 text-white font-sans font-medium">{inc.tipo_incidente}</td>
                    <td className="py-2.5 px-3">
                      <PriorityBadge priority={inc.prioridad} size="sm" />
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 truncate max-w-[140px] font-sans">
                      {inc.municipio}, {inc.colonia || inc.calle || 'Zona Centro'}
                    </td>
                    <td className="py-2.5 px-3">
                      <IncidentStatusBadge status={inc.estado} />
                    </td>
                    <td className="py-2.5 px-3 text-purple-300 font-bold">
                      {inc.unidad_asignada || <span className="text-slate-600 font-normal">Sin unidad</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Panel de Llamadas Recientes */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-emerald-400" />
              <h3 className="font-mono text-sm font-bold text-white uppercase tracking-wider">
                LLAMADAS RECIENTES
              </h3>
            </div>
            <NavLink
              to="/calls"
              className="text-xs font-mono text-blue-400 hover:text-blue-300 flex items-center gap-1"
            >
              <span>Historial</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </NavLink>
          </div>

          <div className="space-y-2.5 font-mono text-xs overflow-y-auto max-h-[300px]">
            {callsHistory.slice(0, 5).map((call) => (
              <div 
                key={call.id}
                className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 hover:border-slate-700 transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs">{call.numero_origen}</span>
                    <CallStatusBadge status={call.estado} />
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Operador: {call.operador_nombre} • Ext. {call.extension_destino}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-slate-300 text-xs font-bold block">{call.hora}</span>
                  <span className="text-[10px] text-slate-500">
                    {call.duracion_segundos > 0 ? `${call.duracion_segundos}s` : '0s'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FILA 4: GRÁFICA DE LLAMADAS POR HORA */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-400" />
            <h3 className="font-mono text-xs font-bold text-white uppercase tracking-wider">
              AFLUENCIA DE LLAMADAS POR HORA (CAD TRÁFICO)
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-500">Últimas 24 horas</span>
        </div>

        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hourlyStats}>
              <XAxis dataKey="hora" stroke="#64748b" fontSize={10} fontVariant="monospace" />
              <YAxis stroke="#64748b" fontSize={10} fontVariant="monospace" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#090d16', borderColor: '#1e293b', borderRadius: '8px', fontSize: '11px', fontFamily: 'monospace' }}
              />
              <Bar dataKey="llamadas" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
