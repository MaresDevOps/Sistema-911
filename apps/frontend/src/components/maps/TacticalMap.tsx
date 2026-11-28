import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { Incident, Unit } from '../../types/cad.types';
import { PriorityBadge } from '../common/StatusBadges';
import { isIncidentOpen, isUnitVisibleOnMap } from '../../services/mapVisibility';
import { usePresenceClock } from '../../services/usePresenceClock';

// Solución para iconos en Leaflet con Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Iconos personalizados con HTML/SVG para cada tipo operativo de misión crítica
const createCustomIcon = (bgColor: string, text: string) => {
  return L.divIcon({
    className: 'custom-cad-marker',
    html: `
      <div style="
        background-color: ${bgColor};
        color: white;
        border: 2px solid white;
        border-radius: 9999px;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: monospace;
        font-weight: bold;
        font-size: 11px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.6);
      ">
        ${text}
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });
};

const policeIcon = createCustomIcon('#2563eb', 'POL');
const ambulanceIcon = createCustomIcon('#059669', 'AMB');
const fireIcon = createCustomIcon('#ea580c', 'BOM');
const pcIcon = createCustomIcon('#0d9488', 'PC');

const getUnitIcon = (tipo: Unit['tipo']) => {
  switch (tipo) {
    case 'POLICIA': return policeIcon;
    case 'AMBULANCIA': return ambulanceIcon;
    case 'BOMBEROS': return fireIcon;
    case 'PROTECCION_CIVIL': return pcIcon;
    default: return policeIcon;
  }
};

const getIncidentMarkerIcon = (prioridad: Incident['prioridad']) => {
  const color = prioridad === 'CRITICA' ? '#dc2626' : prioridad === 'ALTA' ? '#f97316' : '#eab308';
  return createCustomIcon(color, '911');
};

function MapCenterController({ center }: { center?: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] != null && center[1] != null) {
      map.flyTo(center, 15, { duration: 1.2 });
    }
  }, [center?.[0], center?.[1], map]);
  return null;
}

function MapClickController({ onMapClick }: { onMapClick?: (latitude: number, longitude: number) => void }) {
  useMapEvents({ click: event => onMapClick?.(event.latlng.lat, event.latlng.lng) });
  return null;
}

// Encuadra todos los marcadores visibles la primera vez que hay datos (sin pisar flyTo de selección)
function MapBoundsController({ points, active }: { points: [number, number][]; active: boolean }) {
  const map = useMap();
  const fitted = useRef(false);
  useEffect(() => {
    if (!active || fitted.current || !points.length) return;
    fitted.current = true;
    if (points.length === 1) map.setView(points[0], 14);
    else map.fitBounds(points, { padding: [50, 50], maxZoom: 14 });
  }, [points, active, map]);
  return null;
}

interface TacticalMapProps {
  incidents?: Incident[];
  units?: Unit[];
  center?: [number, number] | null;
  onSelectIncident?: (incident: Incident) => void;
  onSelectUnit?: (unit: Unit) => void;
  onMapClick?: (latitude: number, longitude: number) => void;
  selectedLocation?: { latitude: number; longitude: number; label?: string } | null;
  heightClass?: string;
}

export const TacticalMap: React.FC<TacticalMapProps> = ({
  incidents = [],
  units = [],
  center,
  onSelectIncident,
  onSelectUnit,
  onMapClick,
  selectedLocation,
  heightClass = 'h-full min-h-[400px]',
}) => {
  const defaultCenter: [number, number] = [19.4326, -99.1332]; // CDMX Centro
  const now = usePresenceClock();
  const visibleIncidents = incidents.filter(isIncidentOpen);
  const visibleUnits = units.filter(unit => isUnitVisibleOnMap(unit, now));
  const markerPoints: [number, number][] = [
    ...visibleIncidents.map(i => [i.latitud, i.longitud] as [number, number]),
    ...visibleUnits.map(u => [u.latitud, u.longitud] as [number, number]),
  ].filter(p => p[0] != null && p[1] != null);

  return (
    <div className={`w-full ${heightClass} relative z-0 rounded-xl overflow-hidden border border-slate-800`}>
      <MapContainer
        center={defaultCenter}
        zoom={12}
        zoomControl={false}
        className="w-full h-full"
      >
        <MapCenterController center={center} />
        <MapBoundsController points={markerPoints} active={!center} />
        <MapClickController onMapClick={onMapClick} />
        
        {/* OpenStreetMap Tile Layer en modo oscuro/contrastado */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="map-tiles"
        />
        <ZoomControl position="bottomright" />

        {/* Marcadores de Incidentes */}
        {visibleIncidents.map((inc) => {
          if (inc.latitud == null || inc.longitud == null) return null;
          return (
            <Marker
              key={inc.id}
              position={[inc.latitud, inc.longitud]}
              icon={getIncidentMarkerIcon(inc.prioridad)}
              eventHandlers={{
                click: () => onSelectIncident && onSelectIncident(inc),
              }}
            >
              <Popup className="cad-map-popup">
                <div className="p-2 space-y-1.5 font-sans min-w-[200px]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-900">{inc.folio}</span>
                    <PriorityBadge priority={inc.prioridad} size="sm" />
                  </div>
                  <h4 className="font-bold text-xs text-slate-800">{inc.tipo_incidente}</h4>
                  <p className="text-[11px] text-slate-600 line-clamp-2">{inc.descripcion}</p>
                  <div className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-200">
                    Unidad: {inc.unidad_asignada || 'Sin unidad asignada'}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Marcadores de Unidades */}
        {visibleUnits.map((unit) => {
          if (unit.latitud == null || unit.longitud == null) return null;
          return (
            <Marker
              key={unit.id}
              position={[unit.latitud, unit.longitud]}
              icon={getUnitIcon(unit.tipo)}
              eventHandlers={{
                click: () => onSelectUnit && onSelectUnit(unit),
              }}
            >
              <Popup className="cad-map-popup">
                <div className="p-2 space-y-1 font-sans min-w-[180px]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-900">{unit.codigo}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 font-semibold">{unit.tipo}</span>
                  </div>
                  <p className="text-[11px] text-slate-600">{unit.vehiculo}</p>
                  <p className="text-[10px] font-mono text-emerald-700 font-bold">EN LÍNEA · GPS reciente</p>
                  <p className="text-[10px] font-mono text-blue-600 font-bold">Estado: {unit.estado}</p>
                  <p className="text-[10px] text-slate-500">GPS: {unit.ultima_ubicacion ? new Date(unit.ultima_ubicacion).toLocaleTimeString('es-MX') : 'Sin reporte'}</p>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {selectedLocation && (
          <Marker position={[selectedLocation.latitude, selectedLocation.longitude]}>
            <Popup>
              <div className="p-1 font-sans text-xs font-semibold text-slate-800">
                {selectedLocation.label || 'Ubicación reportada'}
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
};
