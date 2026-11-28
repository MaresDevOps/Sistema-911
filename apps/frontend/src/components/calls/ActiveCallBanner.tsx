import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PhoneCall, PhoneOff, Mic, MicOff, Pause, Play, FilePlus, Radio } from 'lucide-react';
import { useCAD } from '../../context/CADContext';

export const ActiveCallBanner: React.FC = () => {
  const { activeCall, hangupCall, toggleMuteCall, toggleHoldCall } = useCAD();
  const navigate = useNavigate();

  if (!activeCall) return null;

  const formatDuration = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // @ts-ignore
  const isHold = !!activeCall.en_espera;

  return (
    <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 border-b border-emerald-500/40 px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs font-mono shadow-lg shadow-emerald-950/30 z-20 shrink-0">
      {/* Información del llamante y canal */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-400">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span className="font-bold tracking-wider">
            {isHold ? 'EN ESPERA (HOLD)' : 'LLAMADA EN VIVO'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-400">ORIGEN:</span>
          <span className="text-white font-bold text-sm tracking-wide">
            {activeCall.numero_origen}
          </span>
        </div>

        <div className="hidden md:flex items-center gap-1.5 text-slate-400 text-[11px]">
          <span>EXT:</span>
          <span className="text-blue-400 font-bold">{activeCall.extension_destino}</span>
          <span className="text-slate-600">•</span>
          <span className="text-slate-500 truncate max-w-[140px]">{activeCall.canal_asterisk}</span>
        </div>
      </div>

      {/* Cronómetro y Controles */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Duración */}
        <div className="px-3 py-1 rounded bg-black/50 border border-emerald-500/30 font-bold text-emerald-300 text-sm tracking-widest">
          ⏱ {formatDuration(activeCall.duracion_segundos)}
        </div>

        {/* Silenciar */}
        <button
          onClick={toggleMuteCall}
          title={activeCall.silenciado ? 'Activar micrófono' : 'Silenciar micrófono'}
          className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all ${
            activeCall.silenciado
              ? 'bg-amber-600/30 border-amber-500 text-amber-300 font-bold'
              : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white'
          }`}
        >
          {activeCall.silenciado ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{activeCall.silenciado ? 'MUTED' : 'MUTE'}</span>
        </button>

        {/* Poner en espera */}
        <button
          onClick={toggleHoldCall}
          title={isHold ? 'Reanudar llamada' : 'Poner en espera'}
          className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all ${
            isHold
              ? 'bg-blue-600/30 border-blue-500 text-blue-300 font-bold'
              : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white'
          }`}
        >
          {isHold ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{isHold ? 'REANUDAR' : 'HOLD'}</span>
        </button>

        {/* Crear / Vincular Incidente */}
        <button
          onClick={() => navigate('/incidents?new=true')}
          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1.5 shadow-md shadow-blue-950/40 transition-all"
        >
          <FilePlus className="w-3.5 h-3.5" />
          <span>FICHA 911</span>
        </button>

        {/* Colgar llamada */}
        <button
          onClick={hangupCall}
          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-1.5 shadow-md shadow-red-950/40 transition-all"
          title="Colgar y finalizar llamada"
        >
          <PhoneOff className="w-3.5 h-3.5" />
          <span>COLGAR</span>
        </button>
      </div>
    </div>
  );
};
