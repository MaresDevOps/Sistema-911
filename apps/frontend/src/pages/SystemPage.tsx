import React, { useEffect, useState } from 'react';
import { Activity, Server, Radio, Database, Cpu, Shield, RefreshCw, RotateCcw } from 'lucide-react';
import { useConfirmation } from '../context/ConfirmationContext';
import { useAuth } from '../context/AuthContext';
import { useCAD } from '../context/CADContext';
import { ConnectionIndicator } from '../components/common/StatusBadges';

export const SystemPage: React.FC = () => {
  const confirmAction = useConfirmation();
  const { systemHealth, resetToDefaultData, showToast } = useCAD();
  const { token } = useAuth();
  const [asteriskHost, setAsteriskHost] = useState<string>('—');

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    fetch(`${apiUrl}/api/system/asterisk`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (data?.host) setAsteriskHost(data.host); })
      .catch(() => { /* mantiene guion */ });
  }, [systemHealth.asterisk, token]);

  const services = [
    { label: 'Servidor Asterisk PBX 22', status: systemHealth.asterisk, sub: `${asteriskHost} (Tailscale)`, desc: 'Motor de conmutación telefónica y canales PJSIP.' },
    { label: 'Asterisk ARI (REST & WebSocket)', status: systemHealth.ari, sub: `${asteriskHost} /ari`, desc: 'Control de llamadas y eventos para el backend NestJS.' },
    { label: 'Backend API NestJS', status: systemHealth.backend, sub: 'Puerto 3000 /api', desc: 'Servicios REST, autenticación JWT y Socket.IO.' },
    { label: 'Base de Datos PostgreSQL', status: systemHealth.postgres, sub: 'Puerto 5433 (PostGIS)', desc: 'Persistencia espacial de incidentes, unidades y auditoría.' },
    { label: 'Red Segura Tailscale VPN', status: systemHealth.tailscale, sub: 'Mesh VPN', desc: 'Interconexión cifrada entre estaciones y servidor de telefonía.' },
    { label: 'Registro SIP de Operador', status: systemHealth.sip, sub: 'PJSIP / WSS', desc: 'Extensión 1001 / 1002 asignada al puesto de trabajo de la consola.' },
  ];

  const handleResetData = async () => {
    if (await confirmAction({ title: 'Actualizar datos', message: 'Se volverán a consultar los datos operativos del servidor. No se borrará ni reiniciará información.', confirmLabel: 'Actualizar ahora', tone: 'info' })) {
      await resetToDefaultData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="font-mono text-xl md:text-2xl font-black text-white tracking-wide flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-emerald-400" />
            <span>MONITOR DE SALUD DEL SISTEMA (TELEMETRÍA CAD)</span>
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Diagnóstico de enlaces de misión crítica, conectividad Asterisk y sockets
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleResetData}
            className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-mono text-xs flex items-center gap-2 transition-colors"
            title="Recargar incidentes, unidades, operadores y llamadas desde PostgreSQL"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span>RESTABLECER DATOS</span>
          </button>

          <div className="text-right font-mono text-[11px] text-slate-400 hidden sm:block">
            Última verificación: <span className="text-white font-bold">{systemHealth.lastChecked}</span>
          </div>
        </div>
      </div>

      {/* Grid de Servicios */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 font-mono text-xs">
        {services.map((svc, idx) => (
          <div key={idx} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <ConnectionIndicator label={svc.label} status={svc.status} subLabel={svc.sub} />
            <p className="text-slate-400 font-sans text-xs leading-relaxed">
              {svc.desc}
            </p>
          </div>
        ))}
      </div>

      {/* Logs del Sistema / Asterisk Consola Diagnóstico */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
        <h3 className="font-mono text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
          <Server className="w-4 h-4 text-blue-400" />
          <span>REGISTRO DE TELEMETRÍA Y EVENTOS DE INFRAESTRUCTURA</span>
        </h3>

        <div className="p-4 rounded-lg bg-slate-950 font-mono text-xs text-slate-300 space-y-1.5 border border-slate-800/80 max-h-60 overflow-y-auto">
          <div className="text-slate-500">[INFO] Comprobación de infraestructura 911 iniciada...</div>
          <div className="text-emerald-400">[OK] Base de datos PostgreSQL configurada en puerto 5433 (PostGIS activo).</div>
          <div className="text-emerald-400">[OK] Interfaz NestJS preparada para http://localhost:3000/api.</div>
          <div className="text-amber-400">[ESTADO] Servidor Asterisk PBX 22.11.0 en Debian 13 (PJSIP listo en 1001 y 1002).</div>
          <div className="text-blue-400">[INFO] Modo reactivo CAD activo con persistencia y despachador dinámico.</div>
          <div className="text-slate-400">[INFO] Extensión 1001: MicroSIP | Extensión 1002: Linphone.</div>
        </div>
      </div>
    </div>
  );
};
