import { useEffect, useState } from 'react';
import { LogOut, Phone, Settings2, Radio, Activity } from 'lucide-react';
import { useCAD } from '../../context/CADContext';
import { useAuth } from '../../context/AuthContext';
import { DialpadModal } from '../calls/DialpadModal';

export const Topbar = ({onPhoneSettings}:{onPhoneSettings?:()=>void}) => {
  const {systemHealth,triggerDemoIncomingCall,incomingCall,activeCall}=useCAD();
  const {user,logout}=useAuth();
  const [now,setNow]=useState(new Date());
  const [dialpad,setDialpad]=useState(false);
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(timer);},[]);
  const statuses=[
    {label:'Asterisk',value:systemHealth.asterisk,ok:systemHealth.asterisk==='CONECTADO'},
    {label:'SIP',value:systemHealth.sip,ok:systemHealth.sip==='REGISTRADO'},
    {label:'API',value:systemHealth.backend,ok:systemHealth.backend==='CONECTADO'},
    {label:'Base de datos',value:systemHealth.postgres,ok:systemHealth.postgres==='CONECTADO'},
  ];
  return <>
    <header className="relative z-10 shrink-0 border-b border-slate-800 bg-slate-950 text-slate-200">
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 lg:px-6">
        <div className="flex min-w-0 items-center gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-400"><Radio size={18}/></div><div><p className="text-sm font-semibold tracking-wide text-white">Centro de operaciones</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500"><span className={`h-1.5 w-1.5 rounded-full ${activeCall?'bg-amber-400':'bg-emerald-400'}`}/>{activeCall?'Llamada en curso':'Consola de despacho 911'}</p></div></div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-2 hidden text-right xl:block"><p className="font-mono text-sm tabular-nums text-white">{now.toLocaleTimeString('es-MX',{timeZone:'America/Mexico_City',hour12:false})}</p><p className="text-[10px] text-slate-500">{now.toLocaleDateString('es-MX',{timeZone:'America/Mexico_City',day:'2-digit',month:'short',year:'numeric'})}</p></div>
          <button onClick={()=>setDialpad(true)} className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"><Phone size={15}/>Marcar</button>
          <button onClick={onPhoneSettings} className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"><Settings2 size={15}/><span className="hidden sm:inline">Telefonía</span></button>
          <div className="ml-1 flex items-center gap-2 border-l border-slate-800 pl-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/15 text-xs font-semibold text-blue-300">{(user?.username || 'U').slice(0,2).toUpperCase()}</div><div className="hidden md:block"><p className="max-w-32 truncate text-xs font-semibold">{user?.username}</p><p className="text-[10px] text-slate-500">{user?.role==='ADMIN'?'Administrador':user?.role==='SUPERVISOR'?'Supervisor':'Operador'}</p></div></div>
          <button onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión" className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-400"><LogOut size={17}/></button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/60 bg-slate-900/40 px-4 py-2 lg:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">{statuses.map(status=><div key={status.label} title={`${status.label}: ${status.value}`} className="flex items-center gap-1.5 whitespace-nowrap text-[11px]"><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.ok?'bg-emerald-400':'bg-amber-400'}`}/><span className="text-slate-400">{status.label}</span><span className={status.ok?'text-emerald-400':'text-amber-400'}>{status.ok?(status.label==='SIP'?'Registrado':'En línea'):'Sin conexión'}</span></div>)}</div>
        {user?.role==='ADMIN'&&<button disabled={!!incomingCall||!!activeCall} onClick={triggerDemoIncomingCall} className="flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-amber-300 disabled:opacity-30"><Activity size={12}/>Simular llamada</button>}
      </div>
    </header>
    <DialpadModal isOpen={dialpad} onClose={()=>setDialpad(false)}/>
  </>;
};
