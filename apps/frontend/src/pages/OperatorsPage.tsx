import React from 'react';
import { 
  Users, 
  Radio, 
  PhoneCall, 
  ShieldAlert, 
  CheckCircle2, 
  XCircle,
  Clock
} from 'lucide-react';
import { useCAD } from '../context/CADContext';
import { OperatorStatusBadge } from '../components/common/StatusBadges';

export const OperatorsPage: React.FC = () => {
  const { operators, systemHealth } = useCAD();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="font-mono text-xl md:text-2xl font-black text-white tracking-wide flex items-center gap-2.5">
            <Users className="w-6 h-6 text-blue-400" />
            <span>OPERADORES Y ESTACIONES CAD</span>
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Supervisión de despachadores, extensiones SIP PJSIP y carga operativa
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
          <Radio className="w-4 h-4 text-emerald-400" />
          <span>Extensiones Asterisk monitoreadas: 1001, 1002, 1100, 3001</span>
        </div>
      </div>

      {/* Grid de Operadores */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {operators.map((op) => (
          <div 
            key={op.id}
            className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4 hover:border-slate-700 transition-all font-mono"
          >
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded bg-blue-900/30 border border-blue-500/30 text-blue-300 font-bold text-xs">
                Ext. {op.extension}
              </span>
              <OperatorStatusBadge status={op.estado} />
            </div>

            <div>
              <h3 className="font-bold text-sm text-white font-sans">{op.nombre}</h3>
              <span className="text-[11px] text-slate-400">@{op.username} ({op.rol})</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-[11px]">SIP REGISTRADO:</span>
                {op.sip_registrado ? (
                  <span className="flex items-center gap-1 text-emerald-400 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    EN LÍNEA
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-slate-500 text-[11px]">
                    <XCircle className="w-3.5 h-3.5" />
                    NO REGISTRADO
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-[11px]">INICIO SESIÓN:</span>
                <span className="text-slate-300 text-[11px]">{op.hora_inicio_sesion}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-[11px]">LLAMADAS ATENDIDAS:</span>
                <span className="text-white font-bold">{op.llamadas_atendidas}</span>
              </div>
            </div>

            {op.llamada_actual_id && (
              <div className="p-2 rounded bg-blue-950/40 border border-blue-500/30 text-xs text-blue-300 flex items-center gap-2">
                <PhoneCall className="w-4 h-4 animate-pulse" />
                <span>En llamada activa...</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
