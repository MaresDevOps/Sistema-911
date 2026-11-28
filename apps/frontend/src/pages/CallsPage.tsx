import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  PhoneCall, 
  Search, 
  Filter, 
  Clock, 
  ArrowRight,
  ShieldAlert 
} from 'lucide-react';
import { useCAD } from '../context/CADContext';
import { CallStatusBadge } from '../components/common/StatusBadges';
import { ActiveCallPanel } from '../components/calls/ActiveCallPanel';

export const CallsPage: React.FC = () => {
  const { callsHistory, activeCall } = useCAD();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('TODOS');

  const filteredCalls = callsHistory.filter(c => {
    const matchesSearch = 
      c.numero_origen.includes(searchTerm) ||
      c.operador_nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.extension_destino.includes(searchTerm);

    const matchesStatus = filterStatus === 'TODOS' || c.estado === filterStatus;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="font-mono text-xl md:text-2xl font-black text-white tracking-wide flex items-center gap-2.5">
            <PhoneCall className="w-6 h-6 text-emerald-400" />
            <span>REGISTRO DE LLAMADAS 911 (CDR)</span>
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Historial de tráfico telefónico, grabaciones, canales Asterisk PJSIP y tiempos de respuesta
          </p>
        </div>
      </div>

      {/* Si hay llamada activa, mostrarla arriba */}
      {activeCall && (
        <ActiveCallPanel />
      )}

      {/* Filtros */}
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 font-mono text-xs">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por número o extensión..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="TODOS">Todos los Estados</option>
              <option value="RINGING">TIMBRANDO (RINGING)</option>
              <option value="ANSWERED">ATENDIDA (ANSWERED)</option>
              <option value="MISSED">PERDIDA (MISSED)</option>
              <option value="REJECTED">RECHAZADA (REJECTED)</option>
              <option value="ENDED">FINALIZADA (ENDED)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabla de Llamadas */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4">Hora</th>
                <th className="py-3 px-4">Número Origen</th>
                <th className="py-3 px-4">Destino</th>
                <th className="py-3 px-4">Operador</th>
                <th className="py-3 px-4">Duración</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4">Incidente</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredCalls.map((call) => (
                <tr key={call.id} className="hover:bg-slate-800/60 transition-colors">
                  <td className="py-3 px-4 text-slate-400">{call.fecha}</td>
                  <td className="py-3 px-4 text-white font-bold">{call.hora}</td>
                  <td className="py-3 px-4 text-emerald-400 font-bold">{call.numero_origen}</td>
                  <td className="py-3 px-4 text-blue-400">Ext. {call.extension_destino}</td>
                  <td className="py-3 px-4 text-slate-300 font-sans">{call.operador_nombre}</td>
                  <td className="py-3 px-4 text-slate-400">{call.duracion_segundos}s</td>
                  <td className="py-3 px-4">
                    <CallStatusBadge status={call.estado} />
                  </td>
                  <td className="py-3 px-4 text-purple-400 font-bold">
                    {call.incidente_folio ? (
                      <NavLink to={`/incidents/${call.incidente_id}`} className="hover:underline">
                        {call.incidente_folio}
                      </NavLink>
                    ) : (
                      <span className="text-slate-600 font-normal">Sin folio</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
