import React from 'react';
import { 
  CheckCircle2, 
  Circle, 
  Clock, 
  User, 
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import type { IncidentTimelineEvent, IncidentStatus } from '../../types/cad.types';

interface IncidentTimelineProps {
  timeline?: IncidentTimelineEvent[];
  currentStatus: IncidentStatus;
}

export const IncidentTimeline: React.FC<IncidentTimelineProps> = ({ 
  timeline = [], 
  currentStatus 
}) => {
  const stages: { stage: IncidentStatus; label: string }[] = [
    { stage: 'CREADO', label: 'CREADO' },
    { stage: 'OPERADOR_ASIGNADO', label: 'OPERADOR' },
    { stage: 'UNIDAD_ASIGNADA', label: 'UNIDAD' },
    { stage: 'EN_CAMINO', label: 'EN CAMINO' },
    { stage: 'EN_SITIO', label: 'EN SITIO' },
    { stage: 'RESUELTO', label: 'RESUELTO' },
  ];

  const getStageIndex = (status: IncidentStatus) => {
    return stages.findIndex(s => s.stage === status);
  };

  const currentIndex = getStageIndex(currentStatus);

  return (
    <div className="space-y-6">
      {/* Barra de Progreso Secuencial CAD */}
      <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
        <div className="flex items-center justify-between relative">
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-800 -translate-y-1/2 z-0" />
          
          {stages.map((s, idx) => {
            const isCompleted = idx <= currentIndex;
            const isCurrent = idx === currentIndex;

            let circleClass = 'bg-slate-900 border-slate-700 text-slate-500';
            if (isCurrent) {
              circleClass = 'bg-blue-600 border-blue-400 text-white ring-4 ring-blue-500/20';
            } else if (isCompleted) {
              circleClass = 'bg-emerald-600 border-emerald-400 text-white';
            }

            return (
              <div key={s.stage} className="relative z-10 flex flex-col items-center">
                <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-mono font-bold transition-all ${circleClass}`}>
                  {isCompleted && !isCurrent ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </div>
                <span className={`text-[10px] font-mono mt-1.5 font-semibold ${isCurrent ? 'text-blue-400' : isCompleted ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Historial Detallado de Eventos */}
      <div className="space-y-3 font-mono text-xs">
        <span className="text-slate-400 font-bold block text-[11px] uppercase tracking-wider">
          REGISTRO DE EVENTOS Y ACCIONES
        </span>
        
        {timeline.length === 0 ? (
          <p className="text-slate-600 text-xs italic">Sin eventos registrados aún.</p>
        ) : (
          <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
            {timeline.map((evt) => (
              <div key={evt.id} className="relative group">
                <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-blue-500 border-2 border-slate-900 ring-2 ring-blue-500/30" />
                
                <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800/80 space-y-1">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-blue-400 font-bold">{evt.stage}</span>
                    <span className="flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="w-3 h-3" />
                      {evt.timestamp}
                    </span>
                  </div>
                  <p className="text-white text-xs font-sans">{evt.description}</p>
                  <div className="text-[10px] text-slate-500 flex items-center gap-1 pt-0.5">
                    <User className="w-3 h-3" />
                    <span>Registrado por: {evt.user}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
