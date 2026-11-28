import React, { useCallback, useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCAD } from '../context/CADContext';

interface AuditEntry {
  id: string;
  hora: string;
  entidad: string;
  usuario: string;
  accion: string;
  detalle: string;
}

export const HistoryPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [error, setError] = useState('');
  const { token } = useAuth();
  const { syncVersion } = useCAD();

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const response = await fetch(`${apiUrl}/api/audit?limit=300`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('No se pudo cargar la bitácora');
      setLogs(await response.json());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar auditoría');
    }
  }, [token]);

  useEffect(() => { void load(); }, [load, syncVersion]);

  const filteredLogs = logs.filter(log =>
    log.detalle.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.usuario.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.entidad.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="pb-2 border-b border-slate-800">
        <h1 className="font-mono text-xl md:text-2xl font-black text-white tracking-wide flex items-center gap-2.5">
          <Clock className="w-6 h-6 text-blue-400" />
          <span>HISTORIAL Y BITÁCORA DE AUDITORÍA CAD</span>
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Trazabilidad inmutable de llamadas, despachos de unidades, cambios de estado y eventos del sistema
        </p>
      </div>

      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 font-mono text-xs">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar evento, usuario o acción..."
          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
            <tr>
              <th className="py-3 px-4">Hora</th>
              <th className="py-3 px-4">Entidad</th>
              <th className="py-3 px-4">Usuario</th>
              <th className="py-3 px-4">Acción</th>
              <th className="py-3 px-4">Detalle Operativo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500 font-sans">
                  {error || 'Sin eventos de auditoría registrados todavía.'}
                </td>
              </tr>
            ) : filteredLogs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-800/50">
                <td className="py-3 px-4 text-white font-bold">{log.hora}</td>
                <td className="py-3 px-4 text-blue-400 font-bold">{log.entidad}</td>
                <td className="py-3 px-4 text-slate-300">@{log.usuario}</td>
                <td className="py-3 px-4 text-amber-400 font-bold">{log.accion}</td>
                <td className="py-3 px-4 text-slate-300 font-sans">{log.detalle}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
