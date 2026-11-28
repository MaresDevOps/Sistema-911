import React, { useState } from 'react';
import { 
  PhoneOff, 
  Mic, 
  MicOff, 
  PhoneForwarded, 
  FilePlus, 
  Clock, 
  Radio, 
  Volume2, 
  VolumeX, 
  Hash, 
  Activity, 
  AlertCircle 
} from 'lucide-react';
import { useCAD } from '../../context/CADContext';

interface ActiveCallPanelProps {
  onOpenIncidentForm?: () => void;
  showIncidentButton?: boolean;
}

export const ActiveCallPanel: React.FC<ActiveCallPanelProps> = ({ 
  onOpenIncidentForm,
  showIncidentButton = true 
}) => {
  const { activeCall, hangupCall, toggleMuteCall, transferCall, systemHealth } = useCAD();
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferTarget, setTransferTarget] = useState('1002');

  if (!activeCall) {
    return (
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-center font-mono">
        <Radio className="w-8 h-8 text-slate-600 mx-auto mb-2" />
        <h3 className="text-slate-400 font-bold text-sm">NO HAY LLAMADA ACTIVA</h3>
        <p className="text-slate-600 text-xs mt-1">Línea libre. Esperando eventos de Asterisk PBX.</p>
      </div>
    );
  }

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-slate-900 border-2 border-emerald-500/50 rounded-2xl shadow-xl shadow-emerald-950/20 overflow-hidden relative">
      {/* Top Header */}
      <div className="bg-slate-950 px-5 py-3 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-mono font-bold text-sm text-emerald-400 uppercase tracking-wider">
            LLAMADA ACTIVA EN CURSO
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-mono text-xs font-semibold">
            {activeCall.audio_conectado ? 'AUDIO CONECTADO' : 'AUDIO DESCONECTADO'}
          </span>
          <span className="font-mono text-xs text-slate-400">
            Canal: {activeCall.canal_asterisk}
          </span>
        </div>
      </div>

      {/* Main Info */}
      <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        {/* Caller Details */}
        <div className="space-y-1">
          <span className="text-[11px] font-mono text-slate-500 uppercase tracking-widest block">
            NÚMERO CIUDADANO
          </span>
          <div className="font-mono text-2xl font-bold text-white tracking-wider flex items-center gap-2">
            <span>{activeCall.numero_origen}</span>
          </div>
          <span className="text-xs font-mono text-slate-400 block">
            Atiende: <span className="text-white font-semibold">{activeCall.operador}</span> (Ext. {activeCall.extension_destino})
          </span>
        </div>

        {/* Timer Display */}
        <div className="text-center p-3 rounded-xl bg-slate-950 border border-slate-800/80">
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-0.5">
            DURACIÓN DE LLAMADA
          </span>
          <div className="font-mono text-3xl font-extrabold text-white tracking-widest flex items-center justify-center gap-2">
            <Clock className="w-5 h-5 text-emerald-400" />
            <span>{formatDuration(activeCall.duracion_segundos)}</span>
          </div>
          <span className="text-[10px] font-mono text-slate-500">
            Iniciada a las {activeCall.hora_inicio}
          </span>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {/* Silenciar */}
          <button
            onClick={toggleMuteCall}
            className={`px-3 py-2.5 rounded-xl font-mono text-xs font-bold flex items-center gap-2 border transition-all ${
              activeCall.silenciado 
                ? 'bg-amber-600/30 border-amber-500 text-amber-300' 
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
            }`}
          >
            {activeCall.silenciado ? <MicOff className="w-4 h-4 text-amber-400" /> : <Mic className="w-4 h-4 text-emerald-400" />}
            <span>{activeCall.silenciado ? 'MUTED' : 'MUTE'}</span>
          </button>

          {/* Transferir */}
          <button
            onClick={() => setShowTransferModal(true)}
            className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-mono text-xs font-bold flex items-center gap-2 transition-all"
          >
            <PhoneForwarded className="w-4 h-4 text-blue-400" />
            <span>TRANSFERIR</span>
          </button>

          {/* Crear Incidente */}
          {showIncidentButton && onOpenIncidentForm && (
            <button
              onClick={onOpenIncidentForm}
              className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-950/50 transition-all"
            >
              <FilePlus className="w-4 h-4" />
              <span>CREAR INCIDENTE</span>
            </button>
          )}

          {/* Colgar */}
          <button
            onClick={hangupCall}
            className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-mono text-xs font-bold flex items-center gap-2 shadow-lg shadow-red-950/50 transition-all active:scale-95"
          >
            <PhoneOff className="w-4 h-4" />
            <span>COLGAR</span>
          </button>
        </div>
      </div>

      {/* Modal de Transferencia Simple */}
      {showTransferModal && (
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-slate-300">Transferir llamada a extensión:</span>
            <select
              value={transferTarget}
              onChange={(e) => setTransferTarget(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-white rounded px-3 py-1 font-mono text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="1001">Ext 1001 (MicroSIP)</option>
              <option value="1002">Ext 1002 (Linphone)</option>
              <option value="1100">Ext 1100 (Supervisor)</option>
              <option value="3001">Ext 3001 (Consola Web)</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                transferCall(transferTarget);
                setShowTransferModal(false);
              }}
              className="px-3 py-1 rounded bg-blue-600 text-white text-xs font-mono font-bold"
            >
              Ejecutar Transferencia
            </button>
            <button
              onClick={() => setShowTransferModal(false)}
              className="px-2.5 py-1 rounded bg-slate-800 text-slate-400 hover:text-white text-xs font-mono"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
