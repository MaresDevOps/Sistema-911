import { useAuth } from '../../context/AuthContext';
import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  PhoneCall, 
  AlertTriangle, 
  Map, 
  Truck, 
  Users, 
  Clock, 
  BarChart3, 
  UserCheck, 
  Settings, 
  Activity, 
  Radio, 
  PhoneForwarded,
  ShieldAlert
} from 'lucide-react';
import { useCAD } from '../../context/CADContext';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const { incomingCall, activeCall, systemHealth } = useCAD();

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/calls', label: 'Llamadas', icon: PhoneCall, badge: activeCall ? 'ACTIVA' : undefined, badgeColor: 'bg-emerald-500' },
    { to: '/incidents', label: 'Incidentes', icon: AlertTriangle },
    { to: '/map', label: 'Mapa Táctico', icon: Map },
    { to: '/units', label: 'Unidades', icon: Truck },
    { to: '/operators', label: 'Operadores', icon: Users },
    { to: '/history', label: 'Historial', icon: Clock },
    { to: '/reports', label: 'Reportes', icon: BarChart3 },
    { to: '/users', label: 'Usuarios / Roles', icon: UserCheck },
    { to: '/settings', label: 'Configuración', icon: Settings },
    { to: '/system', label: 'Monitor Sistema', icon: Activity },
  ];

  return (
    <aside className="w-64 bg-slate-950 border-r border-slate-800/80 flex flex-col h-screen select-none shrink-0 z-20">
      {/* Brand Header */}
      <div className="h-16 px-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/70">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-500 shadow-lg shadow-red-950/50">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <span className="font-mono font-bold tracking-wider text-sm text-white block leading-tight">
              SISTEMA 911
            </span>
            <span className="text-[10px] text-slate-400 font-mono tracking-widest block uppercase">
              CAD Command Cntr
            </span>
          </div>
        </div>
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Sistema en línea" />
      </div>

      {/* Operational Calling Shortcuts (Si hay llamada entrante o activa) */}
      {(incomingCall || activeCall) && (
        <div className="p-3 bg-slate-900/90 border-b border-slate-800">
          {incomingCall && (
            <div className="p-2.5 rounded-lg bg-red-950/50 border border-red-600/60 animate-pulse text-xs text-red-300">
              <div className="flex items-center gap-2 font-bold mb-1">
                <Radio className="w-4 h-4 text-red-400 animate-ping" />
                <span>LLAMADA ENTRANTE</span>
              </div>
              <p className="font-mono text-white text-sm">{incomingCall.numero_origen}</p>
            </div>
          )}

          {activeCall && !incomingCall && (
            <NavLink
              to={`/calls/active/${activeCall.id}`}
              className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/40 block hover:bg-emerald-950/60 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-mono text-emerald-400 font-bold mb-1">
                <span className="flex items-center gap-1.5">
                  <PhoneForwarded className="w-3.5 h-3.5" />
                  EN LLAMADA
                </span>
                <span>{Math.floor(activeCall.duracion_segundos / 60)}:{(activeCall.duracion_segundos % 60).toString().padStart(2, '0')}</span>
              </div>
              <p className="font-mono text-white text-xs truncate">{activeCall.numero_origen}</p>
            </NavLink>
          )}
        </div>
      )}

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1 custom-scrollbar">
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-3 py-1.5">
          Operación CAD
        </div>
        
        {links.filter(link => {
          if (['/users', '/settings', '/system'].includes(link.to)) return user?.role === 'ADMIN';
          if (['/reports', '/history'].includes(link.to)) return ['ADMIN', 'SUPERVISOR'].includes(user?.role || '');
          return ['ADMIN', 'SUPERVISOR', 'OPERATOR'].includes(user?.role || '');
        }).map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{link.label}</span>
              </div>
              {link.badge && (
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded text-black font-bold ${link.badgeColor}`}>
                  {link.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950 text-xs font-mono">
        <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
          <span>ASTERISK 22:</span>
          <span className={systemHealth.asterisk === 'CONECTADO' ? 'text-emerald-400' : 'text-red-400'}>
            {systemHealth.asterisk}
          </span>
        </div>
        <div className="flex items-center justify-between text-slate-400 text-[11px]">
          <span>SIP PJSIP:</span>
          <span className={systemHealth.sip === 'REGISTRADO' ? 'text-emerald-400' : 'text-amber-400'}>
            {systemHealth.sip}
          </span>
        </div>
      </div>
    </aside>
  );
};
