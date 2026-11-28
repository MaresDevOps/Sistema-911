import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon in leaflet with webpack/vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function MapUpdater({ center }: { center?: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, 16, { animate: true, duration: 1.5 });
    }
  }, [center, map]);
  return null;
}

interface IncidentMapProps {
  incidents?: any[];
  units?: any[];
  mapCenter?: [number, number] | null;
  callLocation?: { latitude: number; longitude: number; callId: string } | null;
  onMapClick?: (latlng: any) => void;
}

export default function IncidentMap({ incidents = [], units = [], mapCenter, callLocation, onMapClick }: IncidentMapProps) {
  return (
    <div className="w-full h-full relative z-0">
      <MapContainer 
        center={[19.4326, -99.1332]} // CDMX
        zoom={12} 
        zoomControl={false}
        className="w-full h-full"
      >
        <MapUpdater center={mapCenter} />
        
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="map-tiles"
        />
        <ZoomControl position="bottomright" />
        
        {incidents.map((incident) => (
          incident.latitud != null && incident.longitud != null && (
            <Marker 
              key={incident.id} 
              position={[incident.latitud, incident.longitud]}
            >
              <Popup>
                <div className="p-1">
                  <h3 className="font-bold">{incident.tipo_incidente}</h3>
                  <p className="text-sm">Folio: {incident.folio}</p>
                  <p className="text-sm">Prioridad: {incident.prioridad}</p>
                </div>
              </Popup>
            </Marker>
          )
        ))}

        {units.map((unit) => (
          unit.latitud != null && unit.longitud != null && (
            <Marker 
              key={unit.id} 
              position={[unit.latitud, unit.longitud]}
            >
              <Popup>
                <div className="p-1">
                  <h3 className="font-bold">Unidad {unit.clave}</h3>
                  <p className="text-sm">Tipo: {unit.tipo}</p>
                  <p className="text-sm">Estado: {unit.estado}</p>
                </div>
              </Popup>
            </Marker>
          )
        ))}

        {callLocation && (
          <Marker position={[callLocation.latitude, callLocation.longitude]}>
            <Popup>
              <div className="p-1">
                <h3 className="font-bold text-red-600">Llamada en curso</h3>
                <p className="text-sm text-gray-600">ID: {callLocation.callId}</p>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
