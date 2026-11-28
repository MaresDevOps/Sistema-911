import React from 'react';
import { NavLink } from 'react-router-dom';
import { ArrowLeft, PhoneCall } from 'lucide-react';
import { useCAD } from '../context/CADContext';
import { ActiveCallPanel } from '../components/calls/ActiveCallPanel';
import { IncidentForm } from '../components/incidents/IncidentForm';

export const ActiveCallPage: React.FC = () => {
  const { activeCall } = useCAD();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 pb-2 border-b border-slate-800">
        <NavLink
          to="/dashboard"
          className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 flex items-center justify-center transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </NavLink>
        <div>
          <h1 className="font-mono text-xl font-bold text-white flex items-center gap-2">
            <PhoneCall className="w-5 h-5 text-emerald-400" />
            <span>PUESTO OPERATIVO DE LLAMADA EN CURSO</span>
          </h1>
          <p className="text-xs text-slate-400 font-mono">
            Atención prioritaria y tipificación simultánea del incidente 911
          </p>
        </div>
      </div>

      {/* Control Activo */}
      <ActiveCallPanel showIncidentButton={false} />

      {/* Formulario Integrado al lado/debajo */}
      {activeCall && (
        <div className="pt-2">
          <IncidentForm initialPhone={activeCall.numero_origen} />
        </div>
      )}
    </div>
  );
};
