import React from 'react';
import type { 
  IncidentPriority, 
  IncidentStatus, 
  UnitStatus, 
  CallStatus, 
  OperatorStatus,
  SystemConnectionStatus 
} from '../../types/cad.types';

// ==========================================
// BADGE DE PRIORIDAD
// ==========================================
export const PriorityBadge: React.FC<{ priority: IncidentPriority; size?: 'sm' | 'md' }> = ({ 
  priority, 
  size = 'md' 
}) => {
  const styles: Record<IncidentPriority, string> = {
    CRITICA: 'bg-red-500/20 text-red-400 border-red-500/50 shadow-red-950/50',
    ALTA: 'bg-orange-500/20 text-orange-400 border-orange-500/50',
    MEDIA: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    BAJA: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  };

  const dotColor: Record<IncidentPriority, string> = {
    CRITICA: 'bg-red-400 animate-ping',
    ALTA: 'bg-orange-400',
    MEDIA: 'bg-amber-400',
    BAJA: 'bg-blue-400',
  };

  const padding = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold font-mono tracking-wider uppercase rounded-md border ${styles[priority] || styles.MEDIA} ${padding}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor[priority] || dotColor.MEDIA}`}></span>
      {priority}
    </span>
  );
};

// ==========================================
// BADGE DE ESTADO DE INCIDENTE
// ==========================================
export const IncidentStatusBadge: React.FC<{ status: IncidentStatus }> = ({ status }) => {
  const map: Record<IncidentStatus, { label: string; style: string }> = {
    CREADO: { label: 'CREADO', style: 'bg-slate-800 text-slate-300 border-slate-600' },
    OPERADOR_ASIGNADO: { label: 'OP. ASIGNADO', style: 'bg-blue-900/40 text-blue-300 border-blue-600/50' },
    UNIDAD_ASIGNADA: { label: 'UNID. ASIGNADA', style: 'bg-amber-900/40 text-amber-300 border-amber-600/50' },
    EN_CAMINO: { label: 'EN CAMINO', style: 'bg-orange-900/40 text-orange-300 border-orange-600/50' },
    EN_SITIO: { label: 'EN SITIO', style: 'bg-purple-900/40 text-purple-300 border-purple-600/50' },
    RESUELTO: { label: 'RESUELTO', style: 'bg-emerald-900/40 text-emerald-300 border-emerald-600/50' },
    CANCELADO: { label: 'CANCELADO', style: 'bg-zinc-800 text-zinc-400 border-zinc-700' },
  };

  const item = map[status] || { label: status, style: 'bg-slate-800 text-slate-400 border-slate-700' };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-mono font-medium rounded border ${item.style}`}>
      {item.label}
    </span>
  );
};

// ==========================================
// BADGE DE ESTADO DE UNIDAD
// ==========================================
export const UnitStatusBadge: React.FC<{ status: UnitStatus }> = ({ status }) => {
  const map: Record<UnitStatus, { label: string; style: string; dot: string }> = {
    DISPONIBLE: { label: 'DISPONIBLE', style: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30', dot: 'bg-emerald-400' },
    ASIGNADA: { label: 'ASIGNADA', style: 'bg-blue-500/10 text-blue-400 border-blue-500/30', dot: 'bg-blue-400' },
    EN_CAMINO: { label: 'EN CAMINO', style: 'bg-amber-500/10 text-amber-400 border-amber-500/30', dot: 'bg-amber-400' },
    EN_SITIO: { label: 'EN SITIO', style: 'bg-purple-500/10 text-purple-400 border-purple-500/30', dot: 'bg-purple-400' },
    FUERA_DE_SERVICIO: { label: 'FUERA DE SERV.', style: 'bg-red-500/10 text-red-400 border-red-500/30', dot: 'bg-red-400' },
  };

  const item = map[status] || { label: status, style: 'bg-slate-800 text-slate-400 border-slate-700', dot: 'bg-slate-500' };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-mono font-medium rounded border ${item.style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`}></span>
      {item.label}
    </span>
  );
};

// ==========================================
// BADGE DE ESTADO DE LLAMADA
// ==========================================
export const CallStatusBadge: React.FC<{ status: CallStatus }> = ({ status }) => {
  const map: Record<CallStatus, { label: string; style: string }> = {
    RINGING: { label: 'TIMBRANDO', style: 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse' },
    ANSWERED: { label: 'ATENDIDA', style: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
    ENDED: { label: 'FINALIZADA', style: 'bg-slate-800 text-slate-400 border-slate-700' },
    MISSED: { label: 'PERDIDA', style: 'bg-red-500/15 text-red-400 border-red-500/40' },
    REJECTED: { label: 'RECHAZADA', style: 'bg-zinc-800 text-zinc-400 border-zinc-700' },
    FAILED: { label: 'FALLIDA', style: 'bg-red-900/30 text-red-400 border-red-800' },
  };

  const item = map[status] || { label: status, style: 'bg-slate-800 text-slate-400 border-slate-700' };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-mono font-medium rounded border ${item.style}`}>
      {item.label}
    </span>
  );
};

// ==========================================
// BADGE DE ESTADO DE OPERADOR
// ==========================================
export const OperatorStatusBadge: React.FC<{ status: OperatorStatus }> = ({ status }) => {
  const map: Record<OperatorStatus, { label: string; style: string; dot: string }> = {
    DISPONIBLE: { label: 'DISPONIBLE', style: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400' },
    EN_LLAMADA: { label: 'EN LLAMADA', style: 'bg-blue-500/15 text-blue-300 border-blue-500/30', dot: 'bg-blue-400 animate-pulse' },
    OCUPADO: { label: 'OCUPADO', style: 'bg-amber-500/15 text-amber-300 border-amber-500/30', dot: 'bg-amber-400' },
    DESCONECTADO: { label: 'DESCONECTADO', style: 'bg-slate-800 text-slate-500 border-slate-700', dot: 'bg-slate-600' },
  };

  const item = map[status] || { label: status, style: 'bg-slate-800 text-slate-500 border-slate-700', dot: 'bg-slate-600' };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-mono font-medium rounded border ${item.style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`}></span>
      {item.label}
    </span>
  );
};

// ==========================================
// INDICADOR DE CONEXIÓN DE MODO CENTRO DE CONTROL
// ==========================================
export const ConnectionIndicator: React.FC<{ 
  label: string; 
  status: SystemConnectionStatus | 'REGISTRADO' | 'NO_REGISTRADO'; 
  subLabel?: string;
}> = ({ label, status, subLabel }) => {
  const isOk = status === 'CONECTADO' || status === 'REGISTRADO';
  const isWarn = status === 'PENDIENTE' || status === 'SIN_DATOS';
  
  let dotColor = 'bg-red-500';
  let textColor = 'text-red-400';
  let borderColor = 'border-red-900/40';
  let bgColor = 'bg-red-950/20';

  if (isOk) {
    dotColor = 'bg-emerald-400';
    textColor = 'text-emerald-400';
    borderColor = 'border-emerald-900/40';
    bgColor = 'bg-emerald-950/20';
  } else if (isWarn) {
    dotColor = 'bg-amber-400';
    textColor = 'text-amber-400';
    borderColor = 'border-amber-900/40';
    bgColor = 'bg-amber-950/20';
  }

  return (
    <div className={`flex items-center justify-between px-3 py-2 rounded-lg border ${borderColor} ${bgColor} font-mono text-xs`}>
      <span className="text-slate-400 font-sans font-medium">{label}</span>
      <div className="flex items-center gap-1.5">
        <span className={`w-2 h-2 rounded-full ${dotColor}`}></span>
        <span className={`font-semibold ${textColor}`}>{status}</span>
        {subLabel && <span className="text-slate-500 text-[10px]">({subLabel})</span>}
      </div>
    </div>
  );
};
