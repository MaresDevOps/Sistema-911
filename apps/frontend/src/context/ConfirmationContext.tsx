import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useAuth } from './AuthContext';

interface ConfirmationOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  tone?: 'danger' | 'success' | 'info';
}
type Pending = ConfirmationOptions & { resolve: (confirmed: boolean) => void };
const ConfirmationContext = createContext<((options: ConfirmationOptions) => Promise<boolean>) | null>(null);

export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const current = useRef<Pending | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const { token } = useAuth();
  const settle = useCallback((confirmed: boolean) => {
    const request = current.current;
    current.current = null;
    setPending(null);
    request?.resolve(confirmed);
  }, []);
  const confirmAction = useCallback((options: ConfirmationOptions) => {
    if (current.current) return Promise.resolve(false);
    return new Promise<boolean>(resolve => {
      const request = { ...options, resolve };
      current.current = request;
      setPending(request);
    });
  }, []);

  useEffect(() => { settle(false); }, [token, settle]);
  useEffect(() => () => { current.current?.resolve(false); current.current = null; }, []);
  useEffect(() => {
    if (!pending) { dialog.current?.close(); return; }
    const trigger = document.activeElement as HTMLElement | null;
    dialog.current?.showModal();
    return () => { dialog.current?.close(); if (trigger?.isConnected) trigger.focus(); };
  }, [pending]);

  const tone = pending?.tone || 'danger';
  return <ConfirmationContext.Provider value={confirmAction}>
    {children}
    <dialog ref={dialog} aria-labelledby="confirmation-title" aria-describedby="confirmation-message"
      onCancel={event => { event.preventDefault(); settle(false); }}
      onClick={event => { if (event.target === event.currentTarget) settle(false); }}
      className="m-auto w-[calc(100%_-_2rem)] max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/80 backdrop:backdrop-blur-sm">
      <section className="p-6" onClick={event => event.stopPropagation()}>
        <div className="flex items-start gap-3">
          <div className={`rounded-xl p-2.5 ${tone === 'danger' ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
            {tone === 'success' ? <CheckCircle2 size={23} /> : <AlertTriangle size={23} />}
          </div>
          <div className="flex-1"><h2 id="confirmation-title" className="text-lg font-semibold">{pending?.title}</h2><p id="confirmation-message" className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-300">{pending?.message}</p></div>
          <button type="button" onClick={() => settle(false)} aria-label="Cerrar confirmación" className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"><X size={19} /></button>
        </div>
        <div className="mt-6 flex justify-end gap-3 border-t border-slate-800 pt-4">
          <button type="button" autoFocus onClick={() => settle(false)} className="rounded-lg border border-slate-600 px-4 py-2.5 text-sm font-semibold hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-blue-400">Volver</button>
          <button type="button" onClick={() => settle(true)} className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-white ${tone === 'danger' ? 'bg-red-600 hover:bg-red-500' : tone === 'success' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-blue-600 hover:bg-blue-500'}`}>{pending?.confirmLabel || 'Confirmar'}</button>
        </div>
      </section>
    </dialog>
  </ConfirmationContext.Provider>;
}

export function useConfirmation() {
  const context = useContext(ConfirmationContext);
  if (!context) throw new Error('useConfirmation requiere ConfirmationProvider');
  return context;
}
