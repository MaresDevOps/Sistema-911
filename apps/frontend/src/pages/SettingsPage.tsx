import React, { useEffect, useState } from 'react';
import { Settings, Server, Radio, Database, Shield, Bell, Map, Key } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCAD } from '../context/CADContext';

interface AsteriskStatus {
  connected: boolean;
  host?: string;
  ari: boolean;
  app?: string;
  error?: string;
}

export const SettingsPage: React.FC = () => {
  const { systemHealth } = useCAD();
  const { token } = useAuth();
  const [asterisk, setAsterisk] = useState<AsteriskStatus | null>(null);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    fetch(`${apiUrl}/api/system/asterisk`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.ok ? res.json() : null)
      .then(setAsterisk)
      .catch(() => setAsterisk(null));
  }, [systemHealth.asterisk, token]);

  const ariEndpoint = asterisk?.host ? `http://${asterisk.host}/ari` : 'No configurado';

  return (
    <div className="space-y-6">
      <div className="pb-2 border-b border-slate-800">
        <h1 className="font-mono text-xl md:text-2xl font-black text-white tracking-wide flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-slate-400" />
          <span>CONFIGURACIÓN DEL SISTEMA 911</span>
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Parámetros de enlaces de telefonía, SIP, ARI, seguridad y cartografía
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono text-xs">
        {/* Asterisk / Telefonía */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <Server className="w-4 h-4 text-emerald-400" />
            <span>CONFIGURACIÓN ASTERISK PBX</span>
          </h3>

          <div className="space-y-2 text-slate-300">
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Servidor Host:</span>
              <span className="text-white font-bold">{asterisk?.host || 'Sin datos'}</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Versión Asterisk:</span>
              <span className="text-white font-bold">Asterisk 22.11.0</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Puerto SIP / PJSIP:</span>
              <span className="text-white font-bold">5060 (UDP) / 8089 (WSS)</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Estado Conexión:</span>
              <span className={systemHealth.asterisk === 'CONECTADO' ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                {systemHealth.asterisk}
              </span>
            </div>
          </div>
        </div>

        {/* SIP / PJSIP Extensiones */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <Radio className="w-4 h-4 text-blue-400" />
            <span>PARÁMETROS SIP / CLIENTES</span>
          </h3>

          <div className="space-y-2 text-slate-300">
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Extensión MicroSIP:</span>
              <span className="text-white font-bold">1001 (PJSIP)</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Extensión Linphone:</span>
              <span className="text-white font-bold">1002 (PJSIP)</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Extensión WebRTC Consola:</span>
              <span className="text-white font-bold">3001 (WSS DTLS/SRTP)</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Contraseñas SIP:</span>
              <span className="text-slate-400 font-bold">•••••••••••• (Oculto)</span>
            </div>
          </div>
        </div>

        {/* Asterisk ARI */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <Key className="w-4 h-4 text-amber-400" />
            <span>INTEGRACIÓN ASTERISK ARI</span>
          </h3>

          <div className="space-y-2 text-slate-300">
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Endpoint ARI:</span>
              <span className="text-white font-bold">{ariEndpoint}</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Aplicación ARI:</span>
              <span className="text-white font-bold">{asterisk?.app || 'emergency911'}</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Estado ARI:</span>
              <span className={systemHealth.ari === 'CONECTADO' ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                {systemHealth.ari}
              </span>
            </div>
          </div>
        </div>

        {/* Base de Datos y Backend */}
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-purple-400" />
            <span>BASE DE DATOS Y PERSISTENCIA</span>
          </h3>

          <div className="space-y-2 text-slate-300">
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Motor DB:</span>
              <span className="text-white font-bold">PostgreSQL 15 + PostGIS 3.4</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Puerto DB:</span>
              <span className="text-white font-bold">5433 (emergency_db)</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-500">Backend API:</span>
              <span className="text-white font-bold">NestJS (Puerto 3000)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
