import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useCAD } from '../context/CADContext';

interface ReportSummary {
  incidentes_por_categoria: { codigo: string; nombre: string; total: number }[];
  incidentes_por_prioridad: { prioridad: string; total: number }[];
  incidentes_por_estado: { estado: string; total: number }[];
  incidentes: { total: number; resueltos: number; cancelados: number; abiertos: number };
  llamadas_por_dia: { dia: string; total: number }[];
  llamadas_por_hora: { hora: string; total: number }[];
  promedios: { respuesta_segundos: number | null; despacho_segundos: number | null };
  llamadas: { total: number; hoy: number };
}

const PRIORITY_COLORS: Record<string, string> = {
  critica: '#ef4444',
  alta: '#f97316',
  media: '#f59e0b',
  baja: '#3b82f6',
};
const DAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];

export const ReportsPage: React.FC = () => {
  const { token } = useAuth();
  const { syncVersion } = useCAD();
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const response = await fetch(`${apiUrl}/api/reports/summary`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('No se pudieron cargar los reportes');
      setSummary(await response.json());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar reportes');
    }
  }, [token]);

  useEffect(() => { void load(); }, [load, syncVersion]);

  const dailyCalls = useMemo(() =>
    (summary?.llamadas_por_dia || []).map(row => ({
      dia: DAY_LABELS[new Date(row.dia).getDay()],
      llamadas: row.total,
    })), [summary]);

  const priorityData = useMemo(() =>
    (summary?.incidentes_por_prioridad || []).map(row => ({
      name: row.prioridad.toUpperCase(),
      count: row.total,
      fill: PRIORITY_COLORS[row.prioridad.toLowerCase()] || '#64748b',
    })), [summary]);

  const avgResponse = summary?.promedios.respuesta_segundos;
  const avgDispatch = summary?.promedios.despacho_segundos;
  const resueltos = summary?.incidentes.resueltos ?? 0;
  const totalInc = summary?.incidentes.total ?? 0;
  const eficacia = totalInc > 0 ? ((resueltos / totalInc) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      <div className="pb-2 border-b border-slate-800">
        <h1 className="font-mono text-xl md:text-2xl font-black text-white tracking-wide flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-blue-400" />
          <span>REPORTES Y ESTADÍSTICAS OPERATIVAS</span>
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Tiempos de respuesta, demanda de recursos y análisis estadístico del 911 (datos reales PostgreSQL)
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-950/40 border border-red-500/40 text-red-300 text-xs font-mono">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">
            TIEMPO PROMEDIO DE RESPUESTA TELEFÓNICA
          </span>
          <span className="font-mono text-3xl font-black text-emerald-400 block mt-1">
            {avgResponse != null ? `${avgResponse.toFixed(1)} seg` : '—'}
          </span>
          <span className="text-[10px] font-mono text-slate-400">Desde timbrado hasta contestación</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">
            TIEMPO PROMEDIO DE DESPACHO
          </span>
          <span className="font-mono text-3xl font-black text-blue-400 block mt-1">
            {avgDispatch != null ? `${(avgDispatch / 60).toFixed(1)} min` : '—'}
          </span>
          <span className="text-[10px] font-mono text-slate-400">Desde tipificación hasta asignación</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">
            INCIDENTES RESUELTOS EN EL PERIODO
          </span>
          <span className="font-mono text-3xl font-black text-purple-400 block mt-1">
            {resueltos.toLocaleString('es-MX')}
          </span>
          <span className="text-[10px] font-mono text-slate-400">{eficacia}% eficacia de cierre</span>
        </div>
      </div>

      {/* Gráficas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Llamadas por Día */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <h3 className="font-mono text-xs font-bold text-white uppercase tracking-wider mb-4">
            VOLUMEN DE LLAMADAS POR DÍA DE LA SEMANA
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyCalls}>
                <XAxis dataKey="dia" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#090d16', borderColor: '#1e293b', fontSize: '11px', fontFamily: 'monospace' }} />
                <Bar dataKey="llamadas" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Incidentes por Prioridad */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <h3 className="font-mono text-xs font-bold text-white uppercase tracking-wider mb-4">
            DISTRIBUCIÓN DE INCIDENTES POR PRIORIDAD
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={priorityData} dataKey="count" cx="50%" cy="50%" outerRadius={80} label>
                  {priorityData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#090d16', borderColor: '#1e293b', fontSize: '11px', fontFamily: 'monospace' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
