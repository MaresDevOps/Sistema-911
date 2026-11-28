import React, { useEffect, useRef, useState } from 'react';
import { 
  Save, 
  MapPin, 
  AlertTriangle, 
  ShieldAlert, 
  FileText, 
  User, 
  Phone, 
  CheckCircle2, 
  X,
  LocateFixed,
  Crosshair,
  Trash2,
  LoaderCircle
} from 'lucide-react';
import type { IncidentCategory, IncidentPriority } from '../../types/cad.types';
import { useCAD } from '../../context/CADContext';
import { TacticalMap } from '../maps/TacticalMap';
import { useAuth } from '../../context/AuthContext';

interface IncidentFormProps {
  initialPhone?: string;
  onSuccess?: (folio: string) => void;
  onCancel?: () => void;
}

export const IncidentForm: React.FC<IncidentFormProps> = ({ 
  initialPhone = '', 
  onSuccess,
  onCancel 
}) => {
  const { createIncident, activeCall, setActiveCallLocation } = useCAD();
  const { token } = useAuth();

  const [formData, setFormData] = useState({
    numero_telefono: initialPhone || activeCall?.numero_origen || '',
    nombre_ciudadano: '',
    tipo_incidente: 'ROBO' as IncidentCategory,
    prioridad: 'ALTA' as IncidentPriority,
    descripcion: '',
    municipio: '',
    colonia: '',
    calle: '',
    numero: '',
    codigo_postal: '',
    referencias: '',
    latitud: activeCall?.ubicacion?.latitude ?? null as number | null,
    longitud: activeCall?.ubicacion?.longitude ?? null as number | null,
    ubicacion_origen: activeCall?.ubicacion?.source,
    ubicacion_precision_metros: activeCall?.ubicacion?.accuracyMeters,
    ubicacion_capturada_en: activeCall?.ubicacion?.capturedAt,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');
  const reverseRequestId = useRef(0);
  const addressManuallyEditedRef = useRef(false);

  useEffect(() => {
    if (!activeCall?.ubicacion) return;
    const location = activeCall.ubicacion;
    setFormData(current => ({ ...current,
      latitud: location.latitude,
      longitud: location.longitude,
      ubicacion_origen: location.source,
      ubicacion_precision_metros: location.accuracyMeters,
      ubicacion_capturada_en: location.capturedAt,
    }));
  }, [activeCall?.ubicacion]);

  const incidentCategories: { label: string; value: IncidentCategory }[] = [
    { label: 'Policía / Seguridad', value: 'POLICIA' },
    { label: 'Urgencia Médica', value: 'EMERGENCIA_MEDICA' },
    { label: 'Bomberos / Fuego', value: 'BOMBEROS' },
    { label: 'Accidente Vial', value: 'ACCIDENTE' },
    { label: 'Violencia Familiar / Civil', value: 'VIOLENCIA' },
    { label: 'Robo en Proceso', value: 'ROBO' },
    { label: 'Incendio Estructural', value: 'INCENDIO' },
    { label: 'Protección Civil', value: 'PROTECCION_CIVIL' },
    { label: 'Otro Servicio', value: 'OTRO' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const created = await createIncident(formData);
      setSuccessMsg(`¡Incidente generado con Folio ${created.folio}!`);
      
      setTimeout(() => {
        setIsSubmitting(false);
        if (onSuccess) onSuccess(created.folio);
      }, 1200);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar el incidente');
      setIsSubmitting(false);
    }
  };

  const updateAddressField = (field: 'municipio' | 'colonia' | 'calle' | 'numero' | 'codigo_postal' | 'referencias', value: string) => {
    addressManuallyEditedRef.current = true;
    setFormData(current => ({ ...current, [field]: value }));
  };

  const resolveAddress = async (latitude: number, longitude: number) => {
    const requestId = ++reverseRequestId.current;
    setIsResolvingAddress(true);
    setLocationNotice('Buscando dirección…');
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const response = await fetch(`${apiUrl}/api/geocoding/reverse?${new URLSearchParams({ lat: String(latitude), lon: String(longitude) })}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const address = await response.json();
      if (reverseRequestId.current !== requestId) return;
      if (!addressManuallyEditedRef.current) {
        setFormData(current => ({ ...current,
          municipio: address.municipio || '',
          colonia: address.colonia || '',
          calle: address.calle || '',
          numero: address.numero || '',
          codigo_postal: address.codigo_postal || '',
          referencias: address.referencia || current.referencias,
        }));
        setLocationNotice(address.calle || address.municipio ? 'Dirección completada desde el punto seleccionado.' : 'No se encontró una dirección exacta para este punto.');
      } else {
        setLocationNotice('Ubicación actualizada. Se conservaron los datos escritos por el operador.');
      }
    } catch {
      if (reverseRequestId.current === requestId) setLocationNotice('No se pudo obtener la dirección. Puedes capturarla manualmente.');
    } finally {
      if (reverseRequestId.current === requestId) setIsResolvingAddress(false);
    }
  };

  const saveLocation = (latitude: number, longitude: number, source: 'MAPA' | 'CONSOLA', accuracyMeters?: number) => {
    const location = { latitude, longitude, source, accuracyMeters, capturedAt: new Date().toISOString() };
    setFormData(current => ({ ...current,
      latitud: latitude, longitud: longitude,
      ubicacion_origen: source,
      ubicacion_precision_metros: accuracyMeters,
      ubicacion_capturada_en: location.capturedAt,
    }));
    if (activeCall) setActiveCallLocation(location);
    void resolveAddress(latitude, longitude);
  };

  const useConsoleLocation = () => {
    setErrorMsg('');
    if (!navigator.geolocation) {
      setErrorMsg('Este navegador no permite obtener la ubicación de esta consola. Marca el punto en el mapa.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => saveLocation(position.coords.latitude, position.coords.longitude, 'CONSOLA', Math.round(position.coords.accuracy)),
      () => setErrorMsg('No se pudo obtener la ubicación de esta consola. Verifica el permiso del navegador o marca el punto en el mapa.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const clearLocation = () => {
    setFormData(current => ({ ...current, latitud: null, longitud: null, ubicacion_origen: undefined,
      ubicacion_precision_metros: undefined, ubicacion_capturada_en: undefined }));
    setLocationNotice('');
    if (activeCall) setActiveCallLocation(null);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 relative">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-mono font-bold text-base text-white tracking-wide">
              REGISTRO DE INCIDENTE CAD 911
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              Folio automático consecutivo • Atención Inmediata
            </p>
          </div>
        </div>
        {onCancel && (
          <button 
            type="button" 
            onClick={onCancel}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {successMsg ? (
        <div className="py-12 text-center space-y-3 font-mono animate-in zoom-in-95">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
          <h4 className="text-lg font-bold text-white">{successMsg}</h4>
          <p className="text-xs text-slate-400">Canalizando al despacho de unidades correspondiente...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && <p role="alert" className="text-sm text-red-400">{errorMsg}</p>}
          {/* Fila 1: Contacto y Clasificación */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                TELÉFONO REPORTANTE *
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
                <input
                  type="text"
                  required
                  value={formData.numero_telefono}
                  onChange={(e) => setFormData({ ...formData, numero_telefono: e.target.value })}
                  placeholder="55-0000-0000"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                NOMBRE CIUDADANO
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
                <input
                  type="text"
                  value={formData.nombre_ciudadano}
                  onChange={(e) => setFormData({ ...formData, nombre_ciudadano: e.target.value })}
                  placeholder="Nombre de quien llama"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                PRIORIDAD OPERATIVA *
              </label>
              <select
                value={formData.prioridad}
                onChange={(e) => setFormData({ ...formData, prioridad: e.target.value as IncidentPriority })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="CRITICA">🚨 CRÍTICA (Código Rojo)</option>
                <option value="ALTA">⚠️ ALTA (Respuesta Rápida)</option>
                <option value="MEDIA">⚡ MEDIA (Ordinario)</option>
                <option value="BAJA">ℹ️ BAJA (No urgente)</option>
              </select>
            </div>
          </div>

          {/* Fila 2: Tipo de Emergencia */}
          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">
              TIPO DE EMERGENCIA / MOTIVO *
            </label>
            <select
              value={formData.tipo_incidente}
              onChange={(e) => setFormData({ ...formData, tipo_incidente: e.target.value as IncidentCategory })}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {incidentCategories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Fila 3: Ubicación y Dirección */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-blue-400 font-bold">
              <MapPin className="w-3.5 h-3.5" />
              <span>GEOLOCALIZACIÓN Y DIRECCIÓN DEL EVENTO</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">ALCALDÍA / MUNICIPIO</label>
                <input
                  type="text"
                  value={formData.municipio}
                  onChange={(e) => updateAddressField('municipio', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">COLONIA</label>
                <input
                  type="text"
                  value={formData.colonia}
                  onChange={(e) => updateAddressField('colonia', e.target.value)}
                  placeholder="Ej. Del Valle"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">CALLE</label>
                <input
                  type="text"
                  value={formData.calle}
                  onChange={(e) => updateAddressField('calle', e.target.value)}
                  placeholder="Calle o Avenida"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">NÚMERO</label>
                <input
                  type="text"
                  value={formData.numero}
                  onChange={(e) => updateAddressField('numero', e.target.value)}
                  placeholder="No. Ext. / Int."
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">CÓDIGO POSTAL</label>
                <input
                  type="text"
                  value={formData.codigo_postal}
                  onChange={(e) => updateAddressField('codigo_postal', e.target.value)}
                  placeholder="C.P."
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 mb-0.5">PUNTOS DE REFERENCIA</label>
              <input
                type="text"
                value={formData.referencias}
                onChange={(e) => updateAddressField('referencias', e.target.value)}
                placeholder="Entre qué calles, color de fachada, frente a parque o comercio"
                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white"
              />
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono font-bold text-slate-200">UBICACIÓN REPORTADA</p>
                  <p className="text-[10px] text-slate-500">Haz clic en el mapa donde está la emergencia.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={useConsoleLocation}
                    className="px-2.5 py-1.5 rounded-md border border-blue-500/40 bg-blue-500/10 text-blue-300 text-[10px] font-mono font-bold flex items-center gap-1.5 hover:bg-blue-500/20">
                    <LocateFixed className="w-3.5 h-3.5" /> UBICACIÓN DE ESTA CONSOLA
                  </button>
                  {formData.latitud != null && formData.longitud != null && (
                    <button type="button" onClick={clearLocation}
                      className="px-2.5 py-1.5 rounded-md border border-slate-700 text-slate-400 text-[10px] font-mono font-bold flex items-center gap-1.5 hover:text-white">
                      <Trash2 className="w-3.5 h-3.5" /> BORRAR PUNTO
                    </button>
                  )}
                </div>
              </div>
              <div className="h-56">
                <TacticalMap
                  center={formData.latitud != null && formData.longitud != null ? [formData.latitud, formData.longitud] : null}
                  selectedLocation={formData.latitud != null && formData.longitud != null ? {
                    latitude: formData.latitud, longitude: formData.longitud, label: 'Ubicación reportada'
                  } : null}
                  onMapClick={(latitude, longitude) => saveLocation(latitude, longitude, 'MAPA')}
                  heightClass="h-56"
                />
              </div>
              {formData.latitud != null && formData.longitud != null ? (
                <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-300">
                  <Crosshair className="w-3.5 h-3.5" />
                  {formData.latitud.toFixed(6)}, {formData.longitud.toFixed(6)} · {formData.ubicacion_origen === 'CONSOLA' ? 'ubicación de esta consola' : 'punto marcado por operador'}
                  {formData.ubicacion_precision_metros != null && ` · ±${formData.ubicacion_precision_metros} m`}
                </div>
              ) : (
                <p className="text-[10px] font-mono text-amber-300">Sin punto confirmado. El incidente se puede guardar, pero no aparecerá en el mapa.</p>
              )}
              {(isResolvingAddress || locationNotice) && (
                <p className="flex items-center gap-1.5 text-[10px] font-mono text-blue-300">
                  {isResolvingAddress && <LoaderCircle className="w-3.5 h-3.5 animate-spin" />}
                  {locationNotice}
                </p>
              )}
              <p className="text-[10px] leading-relaxed text-slate-500">La red telefónica no entrega coordenadas automáticamente. Confirma la ubicación con la persona que llama; la opción de consola ubica al operador, no al reportante.</p>
            </div>
          </div>

          {/* Fila 4: Descripción de los Hechos */}
          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">
              DESCRIPCIÓN OPERATIVA DEL INCIDENTE *
            </label>
            <textarea
              required
              rows={3}
              value={formData.descripcion}
              onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
              placeholder="Describa el hecho con claridad: personas afectadas, vehículos involucrados, armas, estado del paciente..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Botón de Guardar */}
          <div className="pt-2 flex justify-end gap-3">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs font-semibold"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-950/50 transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'GUARDANDO...' : 'GUARDAR INCIDENTE'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
