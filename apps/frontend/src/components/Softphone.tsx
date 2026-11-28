import { useEffect, useRef, useState } from 'react';
import { sipService } from '../services/sip';

export default function Softphone({expanded = false,onExpandedChange}:{expanded?:boolean;onExpandedChange?:(open:boolean)=>void} = {}) {
  const audio = useRef<HTMLAudioElement>(null);
  const saved = sipService.savedConfig();
  const [domain, setDomain] = useState(saved?.domain || import.meta.env.VITE_SIP_DOMAIN || '100.123.14.31');
  const [server, setServer] = useState(saved?.wsServer || import.meta.env.VITE_SIP_WS || 'wss://100.123.14.31:8089/ws');
  const [extension, setExtension] = useState(saved?.extension || import.meta.env.VITE_SIP_EXTENSION || '3001');
  const [password, setPassword] = useState(saved?.password || '');
  const [status, setStatus] = useState('Telefonía desconectada');
  const [busy, setBusy] = useState(false);
  const [registered, setRegistered] = useState(false);
  useEffect(() => {
    const unsubscribe = sipService.subscribe(event => {
      if (event.type === 'status') { setStatus(event.message); setRegistered(event.registered); if(event.registered)onExpandedChange?.(false); }
    });
    const cfg = sipService.savedConfig();
    if (cfg && audio.current && !sipService.isActive()) {
      void sipService.connect(cfg.domain, cfg.extension, cfg.password, cfg.wsServer, audio.current)
        .catch(() => {});
    }
    return unsubscribe;
  }, []);
  const connect = async () => {
    if (!audio.current) return;
    setBusy(true);
    try { await sipService.connect(domain.trim(), extension.trim(), password, server.trim(), audio.current); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'No se pudo conectar'); }
    finally { setBusy(false); }
  };
  return (
    <details open={expanded} onToggle={event => onExpandedChange?.(event.currentTarget.open)} className="mx-4 my-2 shrink-0 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs">
      <summary className="cursor-pointer">Telefonía Asterisk · {status}</summary>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label>Dominio SIP<input aria-label="Dominio SIP" className="mt-1 block w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 p-2" value={domain} onChange={e => setDomain(e.target.value)} /></label>
        <label>Servidor WSS<input aria-label="Servidor WSS" className="mt-1 block w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 p-2" value={server} onChange={e => setServer(e.target.value)} /></label>
        <label>Extensión<input aria-label="Extensión SIP" className="mt-1 block w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 p-2" value={extension} onChange={e => setExtension(e.target.value)} /></label>
        <label>Contraseña SIP<input type="password" autoComplete="off" className="mt-1 block w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 p-2" value={password} onChange={e => setPassword(e.target.value)} /></label>
        <button disabled={busy || registered} onClick={() => void connect()} className="rounded bg-blue-600 p-2 disabled:opacity-50">{busy ? 'Conectando…' : 'Conectar extensión'}</button>
        <button onClick={() => void sipService.disconnect().catch(error => setStatus(error.message))} className="rounded bg-slate-700 p-2">Desconectar</button>
      </div>
      <audio ref={audio} autoPlay controls className="mt-2 h-8" />
      <p className="mt-2 text-xs text-slate-400">Permite el micrófono al contestar. La extensión se reconecta sola si se pierde la conexión; "Desconectar" olvida la contraseña.</p>
    </details>
  );
}
