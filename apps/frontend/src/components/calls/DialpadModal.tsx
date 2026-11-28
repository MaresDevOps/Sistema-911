import React, { useState } from 'react';
import { Phone, PhoneCall, PhoneOff, X, Radio, Volume2, Shield, User } from 'lucide-react';
import { useCAD } from '../../context/CADContext';

interface DialpadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DialpadModal: React.FC<DialpadModalProps> = ({ isOpen, onClose }) => {
  const { 
    startOutgoingCall, 
    activeCall, 
    hangupCall, 
    systemHealth,
    triggerDemoIncomingCall 
  } = useCAD();

  const [dialNumber, setDialNumber] = useState('');

  if (!isOpen) return null;

  const handleDigit = (digit: string) => {
    if (dialNumber.length < 15) {
      setDialNumber(prev => prev + digit);
    }
  };

  const handleBackspace = () => {
    setDialNumber(prev => prev.slice(0, -1));
  };

  const handleCall = () => {
    if (!dialNumber) return;
    startOutgoingCall(dialNumber);
    onClose();
  };

  const dialKeys = [
    { num: '1', letters: '' },
    { num: '2', letters: 'ABC' },
    { num: '3', letters: 'DEF' },
    { num: '4', letters: 'GHI' },
    { num: '5', letters: 'JKL' },
    { num: '6', letters: 'MNO' },
    { num: '7', letters: 'PQRS' },
    { num: '8', letters: 'TUV' },
    { num: '9', letters: 'WXYZ' },
    { num: '*', letters: '' },
    { num: '0', letters: '+' },
    { num: '#', letters: '' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 font-mono text-xs space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Radio className="w-4 h-4 text-emerald-400" />
            <span>SOFTPHONE CTI (ASTERISK)</span>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Info de Extensión y Servidor */}
        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 flex items-center justify-between text-[11px]">
          <div>
            <span className="text-slate-500 block">MI EXTENSIÓN:</span>
            <span className="text-emerald-400 font-bold">1001 (MicroSIP PJSIP)</span>
          </div>
          <div className="text-right">
            <span className="text-slate-500 block">ASTERISK:</span>
            <span className={systemHealth.asterisk === 'CONECTADO' ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
              {systemHealth.asterisk}
            </span>
          </div>
        </div>

        {/* Acceso rápido a extensiones de prueba */}
        <div className="space-y-1.5">
          <span className="text-slate-400 text-[10px] block uppercase">Extensiones Rápidas:</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDialNumber('1001')}
              className="py-1.5 px-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-left transition-colors"
            >
              <span className="font-bold text-white block">Ext. 1001</span>
              <span className="text-[10px] text-slate-400">MicroSIP Operador</span>
            </button>
            <button
              type="button"
              onClick={() => setDialNumber('1002')}
              className="py-1.5 px-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-left transition-colors"
            >
              <span className="font-bold text-white block">Ext. 1002</span>
              <span className="text-[10px] text-slate-400">Linphone Móvil</span>
            </button>
          </div>
        </div>

        {/* Pantalla del Dialpad */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
          <input
            type="text"
            readOnly
            value={dialNumber || 'Marcar número...'}
            className={`bg-transparent text-lg font-bold tracking-widest outline-none w-full ${dialNumber ? 'text-white' : 'text-slate-600'}`}
          />
          {dialNumber && (
            <button
              onClick={handleBackspace}
              className="text-slate-400 hover:text-white px-2 py-1 text-xs"
            >
              ⌫
            </button>
          )}
        </div>

        {/* Botones numéricos */}
        <div className="grid grid-cols-3 gap-2">
          {dialKeys.map(k => (
            <button
              key={k.num}
              type="button"
              onClick={() => handleDigit(k.num)}
              className="h-12 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 active:bg-slate-600 border border-slate-700/60 flex flex-col items-center justify-center text-white transition-all select-none"
            >
              <span className="text-base font-bold leading-none">{k.num}</span>
              {k.letters && <span className="text-[9px] text-slate-400 leading-none mt-0.5">{k.letters}</span>}
            </button>
          ))}
        </div>

        {/* Botón de Llamar o Colgar */}
        <div className="pt-2">
          {activeCall ? (
            <button
              type="button"
              onClick={hangupCall}
              className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-red-950/50"
            >
              <PhoneOff className="w-4 h-4" />
              <span>COLGAR LLAMADA ACTUAL</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!dialNumber}
              onClick={handleCall}
              className={`w-full py-3 rounded-xl font-bold text-sm tracking-wider flex items-center justify-center gap-2 transition-all ${
                dialNumber
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/50'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <PhoneCall className="w-4 h-4" />
              <span>INICIAR LLAMADA PJSIP</span>
            </button>
          )}
        </div>

        {/* Simular llamada entrante */}
        <div className="pt-2 border-t border-slate-800/80 text-center">
          <button
            type="button"
            onClick={() => {
              triggerDemoIncomingCall();
              onClose();
            }}
            className="text-amber-400 hover:text-amber-300 text-[11px] underline font-mono"
          >
            Simular llamada entrante de emergencia 911
          </button>
        </div>
      </div>
    </div>
  );
};
