import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldAlert, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  Server, 
  Radio, 
  ArrowRight,
  AlertCircle,
  HelpCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCAD } from '../context/CADContext';

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotNotice, setShowForgotNotice] = useState(false);

  const { login } = useAuth();
  const { systemHealth } = useCAD();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const response = await fetch(`${apiUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok) {
        login(data.token, data.user);
        navigate('/dashboard');
      } else {
        setError(data.message || 'Credenciales inválidas de operador');
      }
    } catch (err) {
      setError('No se pudo contactar el servidor de autenticación. Verifique que el backend esté en línea e intente de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const isServerAvailable = systemHealth.backend === 'CONECTADO';

  return (
    <div className="min-h-screen w-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden select-none">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

      {/* Card Principal */}
      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl shadow-black/80 p-8 relative z-10 backdrop-blur-md">
        {/* Banner Superior Estilo CAD */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-600/15 border-2 border-red-500/40 flex items-center justify-center text-red-500 mb-3 shadow-lg shadow-red-950/50">
            <ShieldAlert className="w-9 h-9" />
          </div>
          <h1 className="font-mono text-xl md:text-2xl font-black text-white tracking-wider">
            SISTEMA DE GESTIÓN 911
          </h1>
          <p className="text-xs text-slate-400 font-mono tracking-widest uppercase mt-0.5">
            Centro de Control y Despacho CAD
          </p>
        </div>

        {/* Indicador de Disponibilidad de Servidor */}
        <div className="mb-5 p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Servidor API:</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${isServerAvailable ? 'bg-emerald-400' : 'bg-red-400 animate-pulse'}`} />
            <span className={isServerAvailable ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
              {isServerAvailable ? 'DISPONIBLE' : 'NO DISPONIBLE'}
            </span>
          </div>
        </div>

        {/* Mensaje de Error */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-950/40 border border-red-500/40 text-red-300 text-xs font-mono flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-mono text-slate-300 mb-1">
              USUARIO / CORREO OPERATIVO
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-300 mb-1">
              CONTRASEÑA
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-10 py-2.5 text-sm text-white font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 transition-colors"
                title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Opciones Adicionales */}
          <div className="flex items-center justify-between text-xs font-mono pt-1">
            <label className="flex items-center gap-2 text-slate-400 hover:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded bg-slate-950 border-slate-700 text-blue-600 focus:ring-0"
              />
              <span>Recordar sesión</span>
            </label>

            <button
              type="button"
              onClick={() => setShowForgotNotice(true)}
              className="text-blue-400 hover:text-blue-300 transition-colors"
            >
              ¿Olvidó contraseña?
            </button>
          </div>

          {showForgotNotice && (
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-400">
              ℹ️ Por política de seguridad CAD, solicite el restablecimiento al Supervisor de Turno o al Administrador C4.
            </div>
          )}

          {/* Botón de Inicio */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-mono font-bold text-sm tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-blue-950/60 transition-all active:scale-[0.99] disabled:opacity-50 mt-6"
          >
            <span>{loading ? 'AUTENTICANDO...' : 'INICIAR SESIÓN'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Footer Seguro */}
        <div className="mt-6 pt-4 border-t border-slate-800/80 text-center font-mono text-[10px] text-slate-500">
          CENTRO DE EMERGENCIAS Y DESPACHO • ACCESO AUDITADO
        </div>
      </div>
    </div>
  );
};
