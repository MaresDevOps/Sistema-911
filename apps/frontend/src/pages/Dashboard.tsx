import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import IncidentMap from '../components/IncidentMap';
import Softphone from '../components/Softphone';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { AlertTriangle, Clock } from 'lucide-react';

const getPriorityClass = (prioridad: string) => {
  if (prioridad === 'alta') return 'bg-red-500/20 text-red-400';
  if (prioridad === 'media') return 'bg-yellow-500/20 text-yellow-400';
  return 'bg-blue-500/20 text-blue-400';
};

export default function Dashboard() {
  const { socket } = useSocket();
  const { token } = useAuth();

  const [incidents, setIncidents] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [activeCall, setActiveCall] = useState<any>(null);
  const [mapCenter, setMapCenter] = useState<[number, number] | null>(null);
  const [callLocation, setCallLocation] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const headers = { 'Authorization': `Bearer ${token}` };
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';

        const [incidentsRes, unitsRes] = await Promise.all([
          fetch(`${apiUrl}/api/incidents`, { headers }),
          fetch(`${apiUrl}/api/units`, { headers })
        ]);

        if (incidentsRes.ok) setIncidents(await incidentsRes.json());
        if (unitsRes.ok) setUnits(await unitsRes.json());
      } catch (err) {
        console.error("Error fetching data:", err);
      }
    };

    fetchData();
  }, [token]);

  useEffect(() => {
    if (!socket) return;

    socket.on('incident:created', (incident: any) => {
      setIncidents(prev => [incident, ...prev]);
    });

    socket.on('incident:updated', ({ dispatch }: any) => {
      // Refresh incidents to reflect status change
    });

    socket.on('unit:location', ({ id, latitude, longitude }: any) => {
      setUnits(prev => prev.map(u =>
        u.id === id ? { ...u, latitud: latitude, longitud: longitude } : u
      ));
    });

    socket.on('call:incoming', (call: any) => {
      setActiveCall(call);
    });

    socket.on('call:ended', (call: any) => {
      if (activeCall?.id === call.id) {
        setActiveCall(null);
        setCallLocation(null);
      }
    });

    socket.on('call:location_updated', (data: any) => {
      setCallLocation(data);
      setMapCenter([data.latitude, data.longitude]);
    });

    return () => {
      socket.off('incident:created');
      socket.off('incident:updated');
      socket.off('unit:location');
      socket.off('call:incoming');
      socket.off('call:ended');
      socket.off('call:location_updated');
    };
  }, [socket, activeCall]);

  return (
    <div className="flex h-screen bg-slate-900 overflow-hidden">
      <Sidebar />

      <main className="flex-1 flex flex-col relative">
        <div className="absolute inset-0 z-0">
          <IncidentMap incidents={incidents} units={units} mapCenter={mapCenter} callLocation={callLocation} />
        </div>

        {/* CTI Softphone Component */}
        <Softphone />

        {/* Incidents Panel */}
        <div className="absolute left-4 top-4 bottom-4 w-96 bg-slate-900/90 backdrop-blur-md border border-slate-700/50 rounded-xl shadow-2xl z-10 flex flex-col">
          <div className="p-4 border-b border-slate-700/50 flex items-center justify-between">
            <h2 className="text-white font-bold text-lg flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              <span>Incidentes Activos</span>
            </h2>
            <span className="bg-blue-500 text-white text-xs font-bold px-2 py-1 rounded-full">
              {incidents.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {incidents.map(inc => (
              <div key={inc.id} className="p-3 bg-slate-800 rounded-lg border border-slate-700 hover:border-slate-500 cursor-pointer transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-white font-medium">{inc.tipo_incidente || 'Incidente'}</span>
                  <span className={`text-xs px-2 py-1 rounded-md font-bold uppercase ${getPriorityClass(inc.prioridad)}`}>
                    {inc.prioridad}
                  </span>
                </div>
                <p className="text-sm text-slate-400 line-clamp-2">{inc.descripcion}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono">Folio: {inc.folio}</span>
                  <span className="flex items-center space-x-1">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(inc.created_at).toLocaleTimeString()}</span>
                  </span>
                </div>
              </div>
            ))}
        </div>
    </div>
      </main >
    </div >
  );
}
