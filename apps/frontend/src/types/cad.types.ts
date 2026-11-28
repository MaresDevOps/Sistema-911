// ==========================================
// TYPES PARA SISTEMA DE GESTION DE EMERGENCIAS 911
// Misión Crítica CAD / Centro de Operaciones
// ==========================================

export type IncidentPriority = 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAJA';

export type IncidentCategory = 
  | 'POLICIA' 
  | 'EMERGENCIA_MEDICA' 
  | 'BOMBEROS' 
  | 'ACCIDENTE' 
  | 'VIOLENCIA' 
  | 'ROBO' 
  | 'INCENDIO' 
  | 'PROTECCION_CIVIL' 
  | 'OTRO';

export type IncidentStatus = 
  | 'CREADO' 
  | 'OPERADOR_ASIGNADO' 
  | 'UNIDAD_ASIGNADA' 
  | 'EN_CAMINO' 
  | 'EN_SITIO' 
  | 'RESUELTO' 
  | 'CANCELADO';

export type UnitType = 'POLICIA' | 'AMBULANCIA' | 'BOMBEROS' | 'PROTECCION_CIVIL';

export type UnitStatus = 'DISPONIBLE' | 'ASIGNADA' | 'EN_CAMINO' | 'EN_SITIO' | 'FUERA_DE_SERVICIO';

export type CallStatus = 'RINGING' | 'ANSWERED' | 'ENDED' | 'MISSED' | 'REJECTED' | 'FAILED';

export type OperatorStatus = 'DISPONIBLE' | 'EN_LLAMADA' | 'OCUPADO' | 'DESCONECTADO';

export type SystemConnectionStatus = 'CONECTADO' | 'DESCONECTADO' | 'SIN_DATOS' | 'PENDIENTE';

export interface SystemHealth {
  asterisk: SystemConnectionStatus;
  ari: SystemConnectionStatus;
  sip: 'REGISTRADO' | 'NO_REGISTRADO' | 'DESCONECTADO';
  backend: SystemConnectionStatus;
  postgres: SystemConnectionStatus;
  tailscale: SystemConnectionStatus;
  lastChecked: string;
}

export interface IncidentTimelineEvent {
  id: string;
  stage: IncidentStatus;
  timestamp: string;
  description: string;
  user: string;
}

export interface Incident {
  id: string;
  folio: string;
  numero_telefono?: string;
  nombre_ciudadano?: string;
  tipo_incidente: IncidentCategory;
  prioridad: IncidentPriority;
  descripcion: string;
  estado: IncidentStatus;
  municipio?: string;
  colonia?: string;
  calle?: string;
  numero?: string;
  codigo_postal?: string;
  referencias?: string;
  latitud?: number | null;
  longitud?: number | null;
  ubicacion_origen?: 'MAPA' | 'CONSOLA';
  ubicacion_precision_metros?: number;
  ubicacion_capturada_en?: string;
  operador_id?: string;
  operador_nombre?: string;
  unidad_asignada?: string;
  unidad_id?: string;
  llamada_id?: string;
  created_at: string;
  updated_at: string;
  timeline?: IncidentTimelineEvent[];
  notas?: string[];
}

export interface CallLocation {
  latitude: number;
  longitude: number;
  source: 'MAPA' | 'CONSOLA';
  accuracyMeters?: number;
  capturedAt: string;
}

export interface Unit {
  id: string;
  codigo: string;
  tipo: UnitType;
  estado: UnitStatus;
  personal: string[];
  vehiculo: string;
  placa: string;
  latitud: number | null;
  longitud: number | null;
  incidente_asignado?: string;
  incidente_id?: string;
  usuario_asignado?: string | null;
  en_linea?: boolean;
  gps_reciente?: boolean;
  ultima_conexion?: string | null;
  ultima_ubicacion?: string | null;
  presencia_verificada_en?: string | null;
  presencia_hasta?: number;
  gps_hasta?: number;
  incidente_detalle?: {
    folio: string;
    tipo_incidente: string;
    prioridad: string;
    descripcion?: string;
    direccion?: string;
    municipio?: string;
    telefono?: string;
    ciudadano?: string;
    estado: string;
  } | null;
  distancia_m?: number;
  ultima_actualizacion: string;
  historial_asignaciones?: {
    folio: string;
    fecha: string;
    resultado: string;
  }[];
}

export interface Operator {
  id: string;
  nombre: string;
  username: string;
  extension: string;
  rol: 'ADMIN' | 'SUPERVISOR' | 'OPERATOR' | 'UNIT';
  estado: OperatorStatus;
  sip_registrado: boolean;
  llamada_actual_id?: string;
  incidente_actual_folio?: string;
  hora_inicio_sesion: string;
  llamadas_atendidas: number;
}

export interface CallRecord {
  id: string;
  call_id: string;
  fecha: string;
  hora: string;
  numero_origen: string;
  extension_destino: string;
  operador_nombre: string;
  operador_extension?: string;
  duracion_segundos: number;
  estado: CallStatus;
  canal_asterisk?: string;
  incidente_folio?: string;
  incidente_id?: string;
  entrada_ts?: string;
}

export interface ActiveCall {
  id: string;
  sip_id?: string;
  call_id: string;
  numero_origen: string;
  extension_destino: string;
  hora_inicio: string;
  duracion_segundos: number;
  estado: 'ANSWERED' | 'RINGING';
  canal_asterisk: string;
  operador: string;
  audio_conectado: boolean;
  silenciado: boolean;
  ubicacion?: CallLocation;
}

export interface IncomingCallEvent {
  id: string;
  sip_id?: string;
  numero_origen: string;
  extension_destino: string;
  hora: string;
  estado: 'RINGING';
}

export interface UserAccount {
  id: string;
  nombre: string;
  email: string;
  username: string;
  rol: 'ADMIN' | 'SUPERVISOR' | 'OPERATOR' | 'UNIT';
  estado: 'ACTIVO' | 'INACTIVO';
  unidad_codigo?: string | null;
  ultimo_acceso: string | null;
}

export const CAD_TYPES_VERSION = '1.0.0';
