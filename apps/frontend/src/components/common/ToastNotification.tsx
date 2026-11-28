import React from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { useCAD } from '../../context/CADContext';

export const ToastNotification: React.FC = () => {
  const { toast, clearToast } = useCAD();

  if (!toast) return null;

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
    error: <XCircle className="w-5 h-5 text-red-400 shrink-0" />,
    info: <Info className="w-5 h-5 text-blue-400 shrink-0" />,
  };

  const borders = {
    success: 'border-emerald-500/50 bg-slate-900/95 text-emerald-200 shadow-emerald-950/40',
    warning: 'border-amber-500/50 bg-slate-900/95 text-amber-200 shadow-amber-950/40',
    error: 'border-red-500/50 bg-slate-900/95 text-red-200 shadow-red-950/40',
    info: 'border-blue-500/50 bg-slate-900/95 text-blue-200 shadow-blue-950/40',
  };

  return (
    <div role={toast.type === 'error' || toast.type === 'warning' ? 'alert' : 'status'} aria-atomic="true" className="fixed bottom-6 right-4 left-4 sm:left-auto sm:right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-200">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-md shadow-2xl font-mono text-xs max-w-md ${borders[toast.type]}`}>
        {icons[toast.type]}
        <div className="flex-1 text-slate-100 font-medium">
          {toast.message}
        </div>
        <button
          onClick={clearToast}
          className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
          aria-label="Cerrar notificación"
          title="Cerrar notificación"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
