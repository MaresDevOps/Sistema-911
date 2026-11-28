import React from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, LogOut, Phone, Map, List, Settings } from 'lucide-react';

export default function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <div className="w-64 bg-slate-800 border-r border-slate-700/50 flex flex-col h-full">
      <div className="p-4 border-b border-slate-700/50 flex items-center space-x-3">
        <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
          <ShieldAlert className="w-6 h-6 text-blue-500" />
        </div>
        <div>
          <h2 className="text-white font-bold tracking-tight">Sistema 911</h2>
          <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-2">
          <button className="w-full flex items-center space-x-3 px-3 py-2.5 bg-blue-500/10 text-blue-400 rounded-lg font-medium transition-colors">
            <Map className="w-5 h-5" />
            <span>Mapa Principal</span>
          </button>
          <button className="w-full flex items-center space-x-3 px-3 py-2.5 text-slate-300 hover:bg-slate-700/50 rounded-lg font-medium transition-colors">
            <List className="w-5 h-5" />
            <span>Incidentes</span>
          </button>
          <button className="w-full flex items-center space-x-3 px-3 py-2.5 text-slate-300 hover:bg-slate-700/50 rounded-lg font-medium transition-colors">
            <Phone className="w-5 h-5" />
            <span>Telefonía</span>
          </button>
          {user?.role === 'admin' && (
            <button className="w-full flex items-center space-x-3 px-3 py-2.5 text-slate-300 hover:bg-slate-700/50 rounded-lg font-medium transition-colors">
              <Settings className="w-5 h-5" />
              <span>Configuración</span>
            </button>
          )}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-700/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center text-sm font-medium text-slate-300">
              {user?.username?.charAt(0).toUpperCase()}
            </div>
            <div className="text-sm">
              <p className="text-white font-medium">{user?.username}</p>
            </div>
          </div>
          <button onClick={logout} className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700/50 rounded-lg transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
