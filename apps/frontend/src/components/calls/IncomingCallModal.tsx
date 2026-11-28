import React, { useState, useRef } from 'react';
import { 
  PhoneCall, 
  PhoneOff, 
  AlertTriangle, 
  Radio, 
  Clock, 
  MapPin,
  ShieldAlert
} from 'lucide-react';
import { useCAD } from '../../context/CADContext';

export const IncomingCallModal: React.FC = () => {
  const { incomingCall, answerCall, rejectCall, systemHealth } = useCAD();

  const [processing, setProcessing] = useState(false);
  const processingRef = useRef(false);
  const perform = async (action: () => Promise<void>) => {
    if (processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);
    try { await action(); }
    finally { processingRef.current = false; setProcessing(false); }
  };

  if (!incomingCall) return null;

  const isSipRegistered = systemHealth.sip === 'REGISTRADO';
  const isAsteriskConnected = systemHealth.asterisk === 'CONECTADO';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-red-500 rounded-2xl shadow-2xl shadow-red-950/60 overflow-hidden relative">
        {/* Banner de Emergencia / Ringing */}
        <div className="bg-red-600 px-6 py-3 flex items-center justify-between text-white animate-pulse">
          <div className="flex items-center gap-3">
            <Radio className="w-6 h-6 animate-spin" />
            <span className="font-mono font-black text-lg tracking-widest uppercase">
              🚨 LLAMADA ENTRANTE 911
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded bg-black/40 font-mono text-xs font-bold uppercase tracking-wider">
            {incomingCall.estado}
          </span>
        </div>

        {/* Contenido Principal */}
        <div className="p-6 space-y-6">
          <div className="text-center py-2">
            <div className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-1">
              Línea Directa de Emergencia
            </div>
            <div className="font-mono font-bold text-3xl md:text-4xl text-white tracking-wider">
              {incomingCall.numero_origen}
            </div>
          </div>

          {/* Grid de Detalles Operativos */}
          <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-950/80 border border-slate-800 font-mono text-xs">
            <div>
              <span className="text-slate-500 block">EXTENSIÓN DESTINO:</span>
              <span className="text-blue-400 font-bold text-sm">
                Ext. {incomingCall.extension_destino}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">HORA DE ENTRADA:</span>
              <span className="text-white font-bold text-sm flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {incomingCall.hora}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">ESTADO SIP / PJSIP:</span>
              <span className={isSipRegistered ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                {systemHealth.sip}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">SERVIDOR ASTERISK:</span>
              <span className={isAsteriskConnected ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                {systemHealth.asterisk}
              </span>
            </div>
          </div>

          {/* Mensaje de Advertencia cuando SIP o Asterisk no están listos */}
          {(!isSipRegistered || !isAsteriskConnected) && (
            <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 flex items-start gap-3 text-amber-300 text-xs font-mono">
              <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400" />
              <div>
                <p className="font-bold text-amber-200 uppercase mb-0.5">
                  MODO DE EVALUACIÓN OPERATIVA
                </p>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Infraestructura Asterisk/ARI en proceso de enlace. Puedes probar el flujo de atención en consola haciendo clic en Contestar para abrir la ficha de incidente.
                </p>
              </div>
            </div>
          )}

          {/* Botones de Respuesta de Misión Crítica */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <button
              disabled={processing}
              onClick={() => void perform(rejectCall)}
              className="py-4 px-6 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 hover:text-white font-mono font-bold text-sm tracking-wider flex items-center justify-center gap-2.5 transition-all shadow-md active:scale-95"
            >
              <PhoneOff className="w-5 h-5 text-red-400" />
              <span>RECHAZAR</span>
            </button>

            <button
              disabled={processing}
              onClick={() => void perform(answerCall)}
              className="py-4 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold text-sm tracking-wider flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-emerald-950/50 active:scale-95"
            >
              <PhoneCall className="w-5 h-5 animate-bounce" />
              <span>{processing ? 'PROCESANDO…' : 'CONTESTAR'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
