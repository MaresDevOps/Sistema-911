import { withPresenceDeadlines } from '../services/mapVisibility';
import { sipService } from '../services/sip';
import { useAuth } from './AuthContext';
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import type {
  SystemHealth,
  Incident,
  Unit,
  Operator,
  CallRecord,
  IncomingCallEvent,
  ActiveCall,
  CallLocation,
  IncidentStatus,
  UnitStatus
} from '../types/cad.types';
import { initialSystemHealth } from '../services/mockData';

export interface ToastNotification {
  id: number;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface CADContextType {
  systemHealth: SystemHealth;
  incidents: Incident[];
  units: Unit[];
  operators: Operator[];
  callsHistory: CallRecord[];

  // Incrementa con cada evento WebSocket de negocio (incidentes, unidades, llamadas, auditoría)
  syncVersion: number;

  // Notificaciones instantáneas (Toast)
  toast: ToastNotification | null;
  showToast: (message: string, type?: ToastNotification['type']) => void;
  clearToast: () => void;

  // Estados de telefonía y CTI
  incomingCall: IncomingCallEvent | null;
  activeCall: ActiveCall | null;
  
  // Acciones operativas de llamada
  answerCall: () => Promise<void>;
  rejectCall: () => Promise<void>;
  hangupCall: () => void;
  toggleMuteCall: () => void;
  toggleHoldCall: () => void;
  transferCall: (targetExtension: string) => void;
  startOutgoingCall: (extension: string) => void;
  triggerDemoIncomingCall: () => void;
  clearIncomingCall: () => void;
  linkCallToIncident: (callId: string, folio: string, incidentId: string) => void;
  setActiveCallLocation: (location: CallLocation | null) => void;
  
  // Gestión de incidentes CAD
  createIncident: (incidentData: Partial<Incident>) => Promise<Incident>;
  updateIncident: (id: string, incidentData: Partial<Incident>) => Promise<boolean>;
  updateIncidentStatus: (id: string, status: IncidentStatus) => Promise<boolean>;
  addIncidentNote: (incidentId: string, noteText: string) => Promise<boolean>;
  deleteIncident: (id: string) => Promise<boolean>;
  
  // Despacho de Unidades
  createUnit: (unitData: Partial<Unit>) => Promise<Unit | null>;
  updateUnit: (id: string, data: Partial<Unit>) => Promise<boolean>;
  deleteUnit: (id: string) => Promise<boolean>;
  updateUnitStatus: (unitId: string, status: UnitStatus) => Promise<boolean>;
  assignUnitToIncident: (incidentId: string, unitId: string) => Promise<boolean>;
  releaseUnitFromIncident: (incidentId: string, unitId: string) => Promise<boolean>;

  // Utilidades del sistema
  resetToDefaultData: () => Promise<void>;
}

const CADContext = createContext<CADContextType | null>(null);

export const CADProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const canUseConsole = !!user && ['ADMIN', 'SUPERVISOR', 'OPERATOR'].includes(user.role);
  const [systemHealth, setSystemHealth] = useState<SystemHealth>(initialSystemHealth);

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [callsHistory, setCallsHistory] = useState<CallRecord[]>([]);
  const [syncVersion, setSyncVersion] = useState(0);
  const socketAlive = useRef(false);

  const [incomingCall, setIncomingCall] = useState<IncomingCallEvent | null>(null);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [toast, setToast] = useState<ToastNotification | null>(null);
  const activeCallRef = useRef<ActiveCall | null>(null);
  useEffect(() => { activeCallRef.current = activeCall; }, [activeCall]);

  const showToast = useCallback((message: string, type: ToastNotification['type'] = 'info') => {
    const id = Date.now();
    setToast({ id, message, type });
  }, []);

  const request = useCallback(async (path: string, method = 'GET', data?: unknown, signal?: AbortSignal) => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const response = await fetch(`${apiUrl}/api/${path}`, {
      method, signal, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'No se pudo completar la operación en PostgreSQL');
    }
    return response.json();
  }, [token]);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    const [savedIncidents, savedUnits] = await Promise.all([
      request('incidents', 'GET', undefined, signal), request('units', 'GET', undefined, signal),
    ]);
    if (!signal?.aborted) { setIncidents(savedIncidents); setUnits(savedUnits.map((unit: Unit) => withPresenceDeadlines(unit))); }
  }, [request]);

  const refreshCalls = useCallback(async (signal?: AbortSignal) => {
    const rows: CallRecord[] = await request('calls', 'GET', undefined, signal);
    if (!signal?.aborted) setCallsHistory(rows);
  }, [request]);

  const refreshOperators = useCallback(async (signal?: AbortSignal) => {
    const rows: Operator[] = await request('operators', 'GET', undefined, signal);
    if (!signal?.aborted) setOperators(rows);
  }, [request]);

  useEffect(() => {
    const controller = new AbortController();
    setIncidents([]); setUnits([]); setCallsHistory([]); setOperators([]);
    if (!token || !canUseConsole) return () => controller.abort();
    let running = false;
    const load = async () => {
      if (running) return;
      running = true;
      try {
        await Promise.all([
          refresh(controller.signal),
          refreshCalls(controller.signal),
          refreshOperators(controller.signal).catch(() => { /* listado de operadores no crítico */ }),
        ]);
      }
      catch (error) { if (!controller.signal.aborted) showToast(error instanceof Error ? error.message : 'No se pudieron cargar los datos', 'error'); }
      finally { running = false; }
    };
    void load();
    // El refresco periódico solo actúa como respaldo cuando el socket está caído;
    // con Socket.IO activo los cambios llegan por eventos en tiempo real.
    const timer = setInterval(() => { if (!socketAlive.current) void load(); }, 10000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [token, canUseConsole, refresh, refreshCalls, refreshOperators, showToast]);

  useEffect(() => {
    if (!token || !canUseConsole) return;
    const controller = new AbortController();
    let running = false;
    const timer = setInterval(async () => {
      if (running) return;
      running = true;
      try {
        const rows: Unit[] = await request('units', 'GET', undefined, controller.signal);
        if (!controller.signal.aborted) setUnits(rows.map(unit => withPresenceDeadlines(unit)));
      } catch {
      } finally { running = false; }
    }, 15000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [token, canUseConsole, request]);

  const clearToast = useCallback(() => {
    setToast(null);
  }, []);

  // Auto-descartar toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, toast.type === 'error' ? 10000 : toast.type === 'warning' ? 7000 : 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Comprobar estado del backend y Asterisk ARI real
  useEffect(() => {
    if (!token || !canUseConsole) return;
    let isMounted = true;
    const checkBackend = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
        const res = await fetch(`${apiUrl}/api`, { signal: AbortSignal.timeout(3000) });
        if (!isMounted) return;

        if (res.ok) {
          let asteriskStatus: 'CONECTADO' | 'DESCONECTADO' = 'DESCONECTADO';
          try {
            const astRes = await fetch(`${apiUrl}/api/system/asterisk`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(3000) });
            if (astRes.ok) {
              const astData = await astRes.json();
              if (astData.connected && astData.ari) {
                asteriskStatus = 'CONECTADO';
              }
            }
          } catch {
            // Silencioso en caso de error temporal
          }

          setSystemHealth(prev => ({
            ...prev,
            backend: 'CONECTADO',
            postgres: 'CONECTADO',
            asterisk: asteriskStatus,
            ari: asteriskStatus,
            lastChecked: new Date().toLocaleTimeString(),
          }));
        } else {
          setSystemHealth(prev => ({
            ...prev,
            backend: 'DESCONECTADO',
            postgres: 'SIN_DATOS',
            asterisk: 'DESCONECTADO',
            ari: 'DESCONECTADO',
            lastChecked: new Date().toLocaleTimeString(),
          }));
        }
      } catch {
        if (!isMounted) return;
        setSystemHealth(prev => ({
          ...prev,
          backend: 'DESCONECTADO',
          postgres: 'SIN_DATOS',
          asterisk: 'DESCONECTADO',
          ari: 'DESCONECTADO',
          lastChecked: new Date().toLocaleTimeString(),
        }));
      }
    };

    checkBackend();
    const interval = setInterval(checkBackend, 10000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [token, canUseConsole]);

  // Escuchar eventos en tiempo real de Asterisk vía WebSocket (Socket.IO)
  useEffect(() => {
    if (!token || !canUseConsole) return;
    let socket: Socket | null = null;
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      socket = io(apiUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 2000,
      });

      socket.on('connect', () => {
        socketAlive.current = true;
        setSystemHealth(prev => ({ ...prev, backend: 'CONECTADO' }));
      });

      socket.on('disconnect', () => {
        socketAlive.current = false;
        setSystemHealth(prev => ({ ...prev, backend: 'DESCONECTADO', asterisk: 'DESCONECTADO', ari: 'DESCONECTADO' }));
      });

      // Eventos de negocio emitidos por el backend (RF-20): refresco reactivo sin polling.
      socket.on('incidents:changed', () => {
        setSyncVersion(v => v + 1);
        void refresh().catch(() => { /* silencioso: el próximo evento reintentará */ });
      });
      socket.on('units:changed', () => {
        setSyncVersion(v => v + 1);
        void refresh().catch(() => { /* silencioso */ });
      });
      socket.on('unit:location', () => {
        void refresh().catch(() => { /* silencioso */ });
      });
      socket.on('calls:changed', () => {
        setSyncVersion(v => v + 1);
        void refreshCalls().catch(() => { /* silencioso */ });
      });
      socket.on('audit:changed', () => {
        setSyncVersion(v => v + 1);
      });

      socket.on('asterisk:connected', () => {
        setSystemHealth(prev => ({
          ...prev,
          asterisk: 'CONECTADO',
          ari: 'CONECTADO',
          lastChecked: new Date().toLocaleTimeString(),
        }));
        showToast('Enlace Asterisk ARI conectado', 'info');
      });

      socket.on('asterisk:disconnected', () => {
        setSystemHealth(prev => ({
          ...prev,
          asterisk: 'DESCONECTADO',
          ari: 'DESCONECTADO',
          lastChecked: new Date().toLocaleTimeString(),
        }));
      });

      // ARI supervisa canales; las llamadas del operador provienen de SIP INVITE.
    } catch (err) {
      console.warn('Error inicializando Socket.IO en cliente:', err);
    }

    return () => {
      socketAlive.current = false;
      if (socket) {
        socket.disconnect();
      }
    };
  }, [token, canUseConsole, showToast, refresh, refreshCalls]);

  useEffect(() => sipService.subscribe(event => {
    if (event.type === 'status') {
      setSystemHealth(previous => ({ ...previous, sip: event.registered ? 'REGISTRADO' : 'NO_REGISTRADO' }));
    } else if (event.type === 'incoming') {
      // Persistir la llamada SIP entrante en la tabla llamadas (RF-03/RF-04)
      void (async () => {
        let dbId = event.id;
        try {
          const record: CallRecord = await request('calls', 'POST', {
            numero_origen: event.number, extension_destino: event.extension, origen: 'SIP',
          });
          dbId = record.id;
        } catch { /* Si el registro falla, la llamada sigue operando por SIP */ }
        setIncomingCall({ id: dbId, sip_id: event.id, numero_origen: event.number,
          extension_destino: event.extension, hora: new Date().toLocaleTimeString(), estado: 'RINGING' });
        showToast(`Llamada SIP entrante: ${event.number}`, 'warning');
        void refreshCalls().catch(() => { /* silencioso */ });
      })();
    } else if (event.type === 'answered') {
      setActiveCall(previous => previous?.sip_id === event.id || previous?.id === event.id
        ? { ...previous, estado: 'ANSWERED', audio_conectado: true } : previous);
    } else if (event.type === 'ended') {
      setIncomingCall(previous => previous?.sip_id === event.id || previous?.id === event.id ? null : previous);
      const ended = activeCallRef.current;
      if (ended && (ended.sip_id === event.id || ended.id === event.id)) {
        void request(`calls/${ended.id}/status`, 'PATCH', { status: 'ENDED' }).catch(() => { /* tolerante */ });
        setActiveCall(null);
        void refreshCalls().catch(() => { /* silencioso */ });
      }
      showToast('Llamada SIP finalizada', 'info');
    }
  }), [showToast, request, refreshCalls]);

  // Temporizador para duración de llamada activa en segundos
  useEffect(() => {
    if (!activeCall) return;

    const timer = setInterval(() => {
      setActiveCall(prev => {
        if (!prev) return null;
        return {
          ...prev,
          duracion_segundos: prev.duracion_segundos + 1,
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeCall]);

  const answerCall = async () => {
    if (!incomingCall) return;
    const call = incomingCall;
    let audio = false;
    try {
      if (call.sip_id && sipService.hasSession(call.sip_id)) {
        await sipService.answer();
        audio = true;
      }
      try {
        await request(`calls/${call.id}/status`, 'PATCH', { status: 'ANSWERED' });
      } catch { /* Llamadas SIP no persistidas aún se operan en consola */ }
      setActiveCall({ id: call.id, sip_id: call.sip_id, call_id: call.id, numero_origen: call.numero_origen,
        extension_destino: call.extension_destino, hora_inicio: new Date().toLocaleTimeString(),
        duracion_segundos: 0, estado: 'ANSWERED', canal_asterisk: audio ? 'SIP/WebRTC' : 'CONSOLA',
        operador: 'Operador Activo', audio_conectado: audio, silenciado: false });
      setIncomingCall(null);
      void refreshCalls().catch(() => { /* silencioso */ });
    } catch (error) { showToast(error instanceof Error ? error.message : 'No se pudo contestar', 'error'); }
  };

  const rejectCall = async () => {
    if (!incomingCall) return;
    const call = incomingCall;
    try {
      if (call.sip_id && sipService.hasSession(call.sip_id)) await sipService.hangup();
      try {
        await request(`calls/${call.id}/status`, 'PATCH', { status: 'REJECTED' });
      } catch { /* tolerante */ }
      setIncomingCall(null);
      void refreshCalls().catch(() => { /* silencioso */ });
    } catch (error) { showToast(error instanceof Error ? error.message : 'No se pudo rechazar', 'error'); }
  };

  const hangupCall = async () => {
    if (!activeCall) return;
    const call = activeCall;
    try {
      if (call.sip_id) await sipService.hangup().catch(() => { /* sesión ya terminada */ });
      try {
        await request(`calls/${call.id}/status`, 'PATCH', { status: 'ENDED' });
      } catch { /* tolerante */ }
      setActiveCall(null);
      void refreshCalls().catch(() => { /* silencioso */ });
    } catch (error) { showToast(error instanceof Error ? error.message : 'No se pudo colgar', 'error'); }
  };

  const startOutgoingCall = async (extension: string) => {
    if (activeCall || incomingCall) { showToast('Ya existe una llamada en curso', 'warning'); return; }
    try {
      const id = await sipService.call(extension);
      if (!sipService.hasSession(id)) return;
      setActiveCall({ id, sip_id: id, call_id: id, numero_origen: `Ext. ${extension}`,
        extension_destino: extension, hora_inicio: new Date().toLocaleTimeString(),
        duracion_segundos: 0, estado: 'RINGING', canal_asterisk: 'SIP/WebRTC',
        operador: 'Operador Activo', audio_conectado: false, silenciado: false });
    } catch (error) { showToast(error instanceof Error ? error.message : 'No se pudo marcar', 'error'); }
  };

  const toggleMuteCall = () => {
    if (!activeCall) return;
    const muted = !activeCall.silenciado;
    sipService.mute(muted);
    setActiveCall(previous => previous ? { ...previous, silenciado: muted } : previous);
  };

  const toggleHoldCall = () => {
    showToast('La función de espera SIP aún no está habilitada', 'warning');
  };

  const transferCall = async (targetExtension: string) => {
    if (!activeCall) return;
    if (!activeCall.sip_id || !sipService.hasSession(activeCall.sip_id)) {
      showToast('La llamada activa no es una sesión SIP transferible', 'warning');
      return;
    }
    try {
      await sipService.transfer(targetExtension);
      showToast(`Transferencia a extensión ${targetExtension} solicitada`, 'info');
      try {
        await request(`calls/${activeCall.id}/status`, 'PATCH', { status: 'ENDED' });
      } catch { /* tolerante */ }
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo transferir', 'error');
    }
  };

  const triggerDemoIncomingCall = async () => {
    try {
      const record: CallRecord = await request('calls', 'POST', {
        numero_origen: '55-5200-9911',
        extension_destino: '3001',
        origen: 'CONSOLA',
      });
      setIncomingCall({
        id: record.id,
        numero_origen: record.numero_origen,
        extension_destino: record.extension_destino || '3001',
        hora: record.hora || new Date().toLocaleTimeString(),
        estado: 'RINGING',
      });
      void refreshCalls().catch(() => { /* silencioso */ });
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo registrar la llamada simulada', 'error');
    }
  };

  const clearIncomingCall = () => {
    setIncomingCall(null);
  };

  const linkCallToIncident = (callId: string, folio: string, incidentId: string) => {
    setCallsHistory(prev => prev.map(c => {
      if (c.call_id === callId || c.id === callId) {
        return { ...c, incidente_folio: folio, incidente_id: incidentId };
      }
      return c;
    }));
    void refreshCalls().catch(() => { /* silencioso */ });
    showToast(`Llamada vinculada al folio ${folio}`, 'success');
  };

  const setActiveCallLocation = (location: CallLocation | null) => {
    setActiveCall(current => current ? { ...current, ubicacion: location || undefined } : current);
    if (location) showToast('Ubicación de la llamada actualizada', 'success');
  };

  // Crear Incidente
  const createIncident = async (incidentData: Partial<Incident>): Promise<Incident> => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const response = await fetch(`${apiUrl}/api/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...incidentData, llamada_id: activeCall?.id }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'No se pudo guardar el incidente en PostgreSQL');
    }
    const created: Incident = await response.json();
    setIncidents(previous => [created, ...previous.filter(item => item.id !== created.id)]);
    showToast(`Folio ${created.folio} guardado en PostgreSQL`, 'success');
    return created;
  };

  const mutate = async (path: string, method: string, data: unknown, message: string): Promise<boolean> => {
    try {
      await request(path, method, data);
      await refresh();
      showToast(message, 'success');
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se guardaron los cambios', 'error');
      return false;
    }
  };
  const updateIncident = (id: string, data: Partial<Incident>) =>
    mutate(`incidents/${id}`, 'PATCH', data, 'Datos del incidente guardados');
  const updateIncidentStatus = (id: string, status: IncidentStatus) =>
    mutate(`incidents/${id}/status`, 'PATCH', { status }, 'Estado del incidente guardado');
  const addIncidentNote = (id: string, text: string) =>
    mutate(`incidents/${id}/notes`, 'POST', { text }, 'Nota guardada en la bitácora');
  const deleteIncident = (id: string) =>
    mutate(`incidents/${id}/status`, 'PATCH', { status: 'CANCELADO' }, 'Incidente cancelado; se conserva su historial');
  const createUnit = async (data: Partial<Unit>): Promise<Unit | null> => {
    try {
      const unit: Unit = await request('units', 'POST', data);
      await refresh();
      showToast(`Unidad ${unit.codigo} guardada`, 'success');
      return unit;
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo guardar la unidad', 'error');
      return null;
    }
  };
  const updateUnit = (id: string, data: Partial<Unit>) => mutate(`units/${id}`, 'PATCH', data, 'Unidad actualizada');
  const deleteUnit = (id: string) => mutate(`units/${id}`, 'DELETE', undefined, 'Unidad retirada del catálogo; historial conservado');
  const assignUnitToIncident = (incidentId: string, unitId: string) =>
    mutate(`units/${unitId}/assign/${incidentId}`, 'POST', {}, 'Unidad asignada en PostgreSQL');
  const releaseUnitFromIncident = (incidentId: string, unitId: string) =>
    mutate(`units/${unitId}/release/${incidentId}`, 'POST', {}, 'Unidad liberada');
  const updateUnitStatus = (unitId: string, status: UnitStatus) =>
    mutate(`units/${unitId}/status`, 'PATCH', { status }, 'Estado de unidad guardado');

  // Recargar todos los datos desde PostgreSQL
  const resetToDefaultData = async () => {
    try {
      await Promise.all([refresh(), refreshCalls(), refreshOperators()]);
      showToast('Datos actualizados desde el servidor', 'success');
    } catch {
      showToast('No se pudieron actualizar todos los datos. Comprueba la conexión e inténtalo de nuevo.', 'error');
    }
  };

  return (
    <CADContext.Provider value={{
      systemHealth,
      incidents,
      units,
      operators,
      callsHistory,
      syncVersion,
      toast,
      showToast,
      clearToast,
      incomingCall,
      activeCall,
      answerCall,
      rejectCall,
      hangupCall,
      toggleMuteCall,
      toggleHoldCall,
      transferCall,
      startOutgoingCall,
      triggerDemoIncomingCall,
      clearIncomingCall,
      linkCallToIncident,
      setActiveCallLocation,
      createIncident,
      updateIncident,
      updateIncidentStatus,
      addIncidentNote,
      deleteIncident,
      createUnit,
      updateUnit,
      deleteUnit,
      updateUnitStatus,
      assignUnitToIncident,
      releaseUnitFromIncident,
      resetToDefaultData,
    }}>
      {children}
    </CADContext.Provider>
  );
};

export const useCAD = () => {
  const context = useContext(CADContext);
  if (!context) throw new Error('useCAD debe ser utilizado dentro de un CADProvider');
  return context;
};

