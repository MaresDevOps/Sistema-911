// =========================================================================
// DEVELOPMENT MOCK DATA (CAD 911 MOCK SET)
// NOTA IMPORTANTE:
// Este archivo contiene únicamente datos mock estructurados para diseño visual,
// prototipado del Centro de Control y soporte sin conexión a Asterisk/ARI.
// Debe ser fácilmente reemplazable cuando el Backend / ARI real esté enlazado.
// =========================================================================

import type { 
  Incident, 
  Unit, 
  Operator, 
  CallRecord, 
  UserAccount, 
  SystemHealth 
} from '../types/cad.types';

// Estado de infraestructura inicial (refleja el estado real comunicado: Debian 13 Asterisk pero ARI y Softphone desconectados)
export const initialSystemHealth: SystemHealth = {
  asterisk: 'DESCONECTADO',
  ari: 'DESCONECTADO',
  sip: 'NO_REGISTRADO',
  backend: 'CONECTADO', // NestJS local funcionando en :3000
  postgres: 'CONECTADO', // Docker :5433 funcionando
  tailscale: 'DESCONECTADO',
  lastChecked: new Date().toLocaleTimeString(),
};

export const mockIncidents: Incident[] = [
  {
    id: 'inc-001',
    folio: 'EMG-2026-000412',
    numero_telefono: '55-1234-5678',
    nombre_ciudadano: 'Carlos Mendoza',
    tipo_incidente: 'ROBO',
    prioridad: 'CRITICA',
    descripcion: 'Robo a mano armada en tienda de conveniencia en progreso. Dos sujetos armados huyeron en motocicleta negra.',
    estado: 'EN_CAMINO',
    municipio: 'Cuauhtémoc',
    colonia: 'Centro Histórico',
    calle: 'Av. Juárez',
    numero: '42',
    codigo_postal: '06000',
    referencias: 'Frente al Hemiciclo a Juárez',
    latitud: 19.4342,
    longitud: -99.1436,
    operador_id: 'op-01',
    operador_nombre: 'Operador 1001 (MicroSIP)',
    unidad_asignada: 'POL-001',
    unidad_id: 'unit-pol-01',
    llamada_id: 'call-101',
    created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    timeline: [
      { id: 'tl-1', stage: 'CREADO', timestamp: '09:15:00', description: 'Llamada 911 recibida y folio generado', user: 'Operador 1001' },
      { id: 'tl-2', stage: 'OPERADOR_ASIGNADO', timestamp: '09:15:30', description: 'Operador clasificó código ROBO CRÍTICO', user: 'Operador 1001' },
      { id: 'tl-3', stage: 'UNIDAD_ASIGNADA', timestamp: '09:17:10', description: 'Despacho de patrulla Sector Alameda POL-001', user: 'Supervisor 1100' },
      { id: 'tl-4', stage: 'EN_CAMINO', timestamp: '09:18:40', description: 'Unidad POL-001 confirma código 3 en desplazamiento', user: 'POL-001' },
    ],
    notas: [
      'C4 reporta seguimiento de cámaras sobre Eje Central hacia el sur.',
      'Denunciante en resguardo dentro del establecimiento.'
    ]
  },
  {
    id: 'inc-002',
    folio: 'EMG-2026-000413',
    numero_telefono: '55-9876-5432',
    nombre_ciudadano: 'Dra. Elena Silva',
    tipo_incidente: 'EMERGENCIA_MEDICA',
    prioridad: 'ALTA',
    descripcion: 'Paciente masculino de 68 años con dolor torácico opresivo irradiado a brazo izquierdo, diaforesis severa.',
    estado: 'EN_SITIO',
    municipio: 'Benito Juárez',
    colonia: 'Del Valle',
    calle: 'Gabriel Mancera',
    numero: '1240',
    codigo_postal: '03100',
    referencias: 'Edificio color terracota, Depto 402',
    latitud: 19.3785,
    longitud: -99.1624,
    operador_id: 'op-02',
    operador_nombre: 'Operador 1002 (Linphone)',
    unidad_asignada: 'AMB-001',
    unidad_id: 'unit-amb-01',
    created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    timeline: [
      { id: 'tl-21', stage: 'CREADO', timestamp: '08:55:00', description: 'Llamada ingresada por familiar del paciente', user: 'Operador 1002' },
      { id: 'tl-22', stage: 'UNIDAD_ASIGNADA', timestamp: '08:57:00', description: 'Asignada Ambulancia Urgencias Médicas AMB-001', user: 'Despacho Médico' },
      { id: 'tl-23', stage: 'EN_CAMINO', timestamp: '09:00:15', description: 'AMB-001 sale de base Insurgentes Sur', user: 'AMB-001' },
      { id: 'tl-24', stage: 'EN_SITIO', timestamp: '09:12:30', description: 'Paramédicos en domicilio iniciando maniobras ACLS', user: 'AMB-001' },
    ],
    notas: [
      'Antecedente de hipertensión y diabetes tipo 2.',
      'Paramédico solicita camilla y vía de traslado a Hospital General.'
    ]
  },
  {
    id: 'inc-003',
    folio: 'EMG-2026-000414',
    numero_telefono: '55-4321-8765',
    nombre_ciudadano: 'Vecinos de Tlatelolco',
    tipo_incidente: 'INCENDIO',
    prioridad: 'CRITICA',
    descripcion: 'Humo denso y llamas visibles en piso 8 de edificio multifamiliar. Posibles personas atrapadas en azotea.',
    estado: 'UNIDAD_ASIGNADA',
    municipio: 'Cuauhtémoc',
    colonia: 'Tlatelolco',
    calle: 'Manuel González',
    numero: 'Edificio Chihuahua',
    codigo_postal: '06900',
    referencias: 'Plaza de las Tres Culturas',
    latitud: 19.4520,
    longitud: -99.1380,
    operador_id: 'op-01',
    operador_nombre: 'Operador 1001 (MicroSIP)',
    unidad_asignada: 'BOM-001',
    unidad_id: 'unit-bom-01',
    created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    timeline: [
      { id: 'tl-31', stage: 'CREADO', timestamp: '09:28:00', description: 'Múltiples llamadas simultáneas por reporte de fuego', user: 'Operador 1001' },
      { id: 'tl-32', stage: 'UNIDAD_ASIGNADA', timestamp: '09:29:40', description: 'Despachada Estación Cuauhtémoc BOM-001 y Cisterna', user: 'Central Bomberos' },
    ],
    notas: [
      'Se activó protocolo de evacuación por brigada de protección civil vecinal.',
      'Corte de gas en proceso en la manzana.'
    ]
  },
  {
    id: 'inc-004',
    folio: 'EMG-2026-000415',
    numero_telefono: '55-8899-7711',
    nombre_ciudadano: 'Mariana Fuentes',
    tipo_incidente: 'ACCIDENTE',
    prioridad: 'MEDIA',
    descripcion: 'Choque por alcance entre camioneta de carga y sedán. Bloqueo de carril central, sin personas prensadas.',
    estado: 'CREADO',
    municipio: 'Miguel Hidalgo',
    colonia: 'Polanco',
    calle: 'Calzada Chivatito',
    numero: 'S/N',
    codigo_postal: '11560',
    referencias: 'Incorporación a Reforma Poniente',
    latitud: 19.4260,
    longitud: -99.1910,
    created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    timeline: [
      { id: 'tl-41', stage: 'CREADO', timestamp: '09:38:00', description: 'Reporte ingresado por automovilista vía botón de pánico / 911', user: 'Operador 1001' }
    ],
    notas: ['Tránsito afectado en dirección Polanco. Se requiere vialidad.']
  },
  {
    id: 'inc-005',
    folio: 'EMG-2026-000416',
    numero_telefono: '55-3344-5566',
    nombre_ciudadano: 'Esteban Lozano',
    tipo_incidente: 'PROTECCION_CIVIL',
    prioridad: 'BAJA',
    descripcion: 'Árbol con riesgo de caída tras ráfagas de viento sobre cables de energía eléctrica secundarios.',
    estado: 'RESUELTO',
    municipio: 'Coyoacán',
    colonia: 'Del Carmen',
    calle: 'Londres',
    numero: '127',
    codigo_postal: '04100',
    latitud: 19.3510,
    longitud: -99.1620,
    created_at: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    timeline: [
      { id: 'tl-51', stage: 'CREADO', timestamp: '06:40:00', description: 'Reporte ciudadano de árbol colapsado', user: 'Operador Turno Nocturno' },
      { id: 'tl-52', stage: 'RESUELTO', timestamp: '08:40:00', description: 'Cuadrilla de Protección Civil concluye retiro y desrame', user: 'PC-001' },
    ],
    notas: ['Área liberada y segura sin daños a inmuebles.']
  }
];

export const mockUnits: Unit[] = [
  {
    id: 'unit-pol-01',
    codigo: 'POL-001',
    tipo: 'POLICIA',
    estado: 'EN_CAMINO',
    personal: ['Oficial Ramírez', 'Oficial Morales'],
    vehiculo: 'Patrulla Dodge Charger Interceptor',
    placa: 'MX-911-P1',
    latitud: 19.4326,
    longitud: -99.1332,
    incidente_asignado: 'EMG-2026-000412',
    incidente_id: 'inc-001',
    ultima_actualizacion: 'Hace 2 min (GPS AVL)',
    historial_asignaciones: [
      { folio: 'EMG-2026-000408', fecha: 'Hoy 07:15', resultado: 'Inspección concluida sin novedad' },
      { folio: 'EMG-2026-000412', fecha: 'Hoy 09:17', resultado: 'Activo en respuesta código 3' }
    ]
  },
  {
    id: 'unit-amb-01',
    codigo: 'AMB-001',
    tipo: 'AMBULANCIA',
    estado: 'EN_SITIO',
    personal: ['TAMP González (Jefe Médico)', 'TAMP Reyes (Conductor)'],
    vehiculo: 'Ambulancia Terapia Intensiva Mercedes Sprinter',
    placa: 'CR-772-M',
    latitud: 19.3785,
    longitud: -99.1624,
    incidente_asignado: 'EMG-2026-000413',
    incidente_id: 'inc-002',
    ultima_actualizacion: 'Hace 1 min (GPS AVL)',
    historial_asignaciones: [
      { folio: 'EMG-2026-000399', fecha: 'Hoy 05:40', resultado: 'Traslado a Hospital Juárez' },
      { folio: 'EMG-2026-000413', fecha: 'Hoy 08:57', resultado: 'Atención en domicilio' }
    ]
  },
  {
    id: 'unit-bom-01',
    codigo: 'BOM-001',
    tipo: 'BOMBEROS',
    estado: 'ASIGNADA',
    personal: ['Subcomandante Peña', 'Cabo Delgado', '4 Bomberos Operativos'],
    vehiculo: 'Autobomba Spartan Gladiator 1500 GPM',
    placa: 'BOM-04-DF',
    latitud: 19.4426,
    longitud: -99.1432,
    incidente_asignado: 'EMG-2026-000414',
    incidente_id: 'inc-003',
    ultima_actualizacion: 'Hace 3 min (GPS AVL)',
    historial_asignaciones: [
      { folio: 'EMG-2026-000414', fecha: 'Hoy 09:29', resultado: 'Desplazamiento a Tlatelolco' }
    ]
  },
  {
    id: 'unit-pol-02',
    codigo: 'POL-002',
    tipo: 'POLICIA',
    estado: 'DISPONIBLE',
    personal: ['Sargento Ortiz', 'Oficial Mendoza'],
    vehiculo: 'Patrulla Ford Explorer Police Interceptor',
    placa: 'MX-912-P2',
    latitud: 19.4180,
    longitud: -99.1570,
    ultima_actualizacion: 'Hace 45 seg (GPS AVL)',
    historial_asignaciones: [
      { folio: 'EMG-2026-000405', fecha: 'Hoy 06:20', resultado: 'Vigilancia preventiva' }
    ]
  },
  {
    id: 'unit-pc-01',
    codigo: 'PC-001',
    tipo: 'PROTECCION_CIVIL',
    estado: 'DISPONIBLE',
    personal: ['Ing. Soto', 'Téc. Villalobos'],
    vehiculo: 'Pick-Up Rescate Rápido Hilux 4x4',
    placa: 'PC-881-CDMX',
    latitud: 19.3550,
    longitud: -99.1550,
    ultima_actualizacion: 'Hace 4 min (GPS AVL)',
    historial_asignaciones: [
      { folio: 'EMG-2026-000416', fecha: 'Hoy 07:10', resultado: 'Árbol retirado' }
    ]
  },
  {
    id: 'unit-amb-02',
    codigo: 'AMB-002',
    tipo: 'AMBULANCIA',
    estado: 'FUERA_DE_SERVICIO',
    personal: ['Sin tripulación asignada'],
    vehiculo: 'Unidad Urgencias Básicas Ford Transit',
    placa: 'CR-774-M',
    latitud: 19.4000,
    longitud: -99.1300,
    ultima_actualizacion: 'Hace 1 hora (En Mantenimiento)',
    historial_asignaciones: []
  }
];

export const mockOperators: Operator[] = [
  {
    id: 'op-01',
    nombre: 'Oficial Operador 1001',
    username: 'operador1001',
    extension: '1001',
    rol: 'OPERATOR',
    estado: 'DISPONIBLE',
    sip_registrado: true, // Registrado vía MicroSIP según infraestructura
    hora_inicio_sesion: '07:00:00',
    llamadas_atendidas: 18,
  },
  {
    id: 'op-02',
    nombre: 'Oficial Operador 1002',
    username: 'operador1002',
    extension: '1002',
    rol: 'OPERATOR',
    estado: 'DISPONIBLE',
    sip_registrado: true, // Registrado vía Linphone según infraestructura
    hora_inicio_sesion: '07:00:00',
    llamadas_atendidas: 14,
  },
  {
    id: 'op-03',
    nombre: 'Operador Consola Web 3001',
    username: 'web_operador',
    extension: '3001',
    rol: 'OPERATOR',
    estado: 'DESCONECTADO',
    sip_registrado: false, // Pendiente enlace SIP.js / WSS
    hora_inicio_sesion: '09:00:00',
    llamadas_atendidas: 0,
  },
  {
    id: 'op-sup',
    nombre: 'Cmdte. Supervisor de Turno',
    username: 'supervisor1100',
    extension: '1100',
    rol: 'SUPERVISOR',
    estado: 'DISPONIBLE',
    sip_registrado: false,
    hora_inicio_sesion: '06:30:00',
    llamadas_atendidas: 6,
  }
];

export const mockCallsHistory: CallRecord[] = [
  {
    id: 'c-101',
    call_id: 'ast-17918200-01',
    fecha: '2026-10-12',
    hora: '09:14:52',
    numero_origen: '55-1234-5678',
    extension_destino: '1001',
    operador_nombre: 'Operador 1001 (MicroSIP)',
    operador_extension: '1001',
    duracion_segundos: 142,
    estado: 'ANSWERED',
    canal_asterisk: 'PJSIP/1001-0000001a',
    incidente_folio: 'EMG-2026-000412',
    incidente_id: 'inc-001',
  },
  {
    id: 'c-102',
    call_id: 'ast-17918200-02',
    fecha: '2026-10-12',
    hora: '08:54:10',
    numero_origen: '55-9876-5432',
    extension_destino: '1002',
    operador_nombre: 'Operador 1002 (Linphone)',
    operador_extension: '1002',
    duracion_segundos: 210,
    estado: 'ANSWERED',
    canal_asterisk: 'PJSIP/1002-0000001b',
    incidente_folio: 'EMG-2026-000413',
    incidente_id: 'inc-002',
  },
  {
    id: 'c-103',
    call_id: 'ast-17918200-03',
    fecha: '2026-10-12',
    hora: '08:35:19',
    numero_origen: '55-7788-9900',
    extension_destino: '1001',
    operador_nombre: 'Operador 1001',
    operador_extension: '1001',
    duracion_segundos: 0,
    estado: 'MISSED',
    canal_asterisk: 'PJSIP/anonymous-0000001c',
  },
  {
    id: 'c-104',
    call_id: 'ast-17918200-04',
    fecha: '2026-10-12',
    hora: '08:12:44',
    numero_origen: '55-3311-2299',
    extension_destino: '1001',
    operador_nombre: 'Operador 1001',
    operador_extension: '1001',
    duracion_segundos: 45,
    estado: 'REJECTED',
    canal_asterisk: 'PJSIP/1001-0000001d',
  },
  {
    id: 'c-105',
    call_id: 'ast-17918200-05',
    fecha: '2026-10-12',
    hora: '07:45:00',
    numero_origen: '55-6677-8899',
    extension_destino: '1002',
    operador_nombre: 'Operador 1002',
    operador_extension: '1002',
    duracion_segundos: 95,
    estado: 'ENDED',
    canal_asterisk: 'PJSIP/1002-0000001e',
  }
];

export const mockUsers: UserAccount[] = [
  {
    id: 'usr-1',
    nombre: 'Administrador Principal',
    email: 'admin@emergencias911.gob.mx',
    username: 'admin',
    rol: 'ADMIN',
    estado: 'ACTIVO',
    ultimo_acceso: 'Hace 5 min',
  },
  {
    id: 'usr-2',
    nombre: 'Comandante de Turno',
    email: 'supervisor@emergencias911.gob.mx',
    username: 'supervisor',
    rol: 'SUPERVISOR',
    estado: 'ACTIVO',
    ultimo_acceso: 'Hoy 06:30',
  },
  {
    id: 'usr-3',
    nombre: 'Operador Despachador 1 (MicroSIP)',
    email: 'op1001@emergencias911.gob.mx',
    username: 'operador1001',
    rol: 'OPERATOR',
    estado: 'ACTIVO',
    ultimo_acceso: 'Hoy 07:00',
  },
  {
    id: 'usr-4',
    nombre: 'Operador Despachador 2 (Linphone)',
    email: 'op1002@emergencias911.gob.mx',
    username: 'operador1002',
    rol: 'OPERATOR',
    estado: 'ACTIVO',
    ultimo_acceso: 'Hoy 07:00',
  }
];

export const mockAuditLogs = [
  { id: 'aud-1', hora: '09:38:00', entidad: 'INCIDENTE', usuario: 'operador1001', accion: 'CREAR_INCIDENTE', detalle: 'Folio generado EMG-2026-000415 (ACCIDENTE)' },
  { id: 'aud-2', hora: '09:29:40', entidad: 'DESPACHO', usuario: 'central_bomberos', accion: 'ASIGNAR_UNIDAD', detalle: 'Unidad BOM-001 asignada a folio EMG-2026-000414' },
  { id: 'aud-3', hora: '09:18:40', entidad: 'UNIDAD', usuario: 'POL-001', accion: 'CAMBIO_ESTADO', detalle: 'Estado modificado a EN_CAMINO' },
  { id: 'aud-4', hora: '09:15:30', entidad: 'INCIDENTE', usuario: 'operador1001', accion: 'CLASIFICAR', detalle: 'Prioridad asignada: CRITICA' },
  { id: 'aud-5', hora: '09:14:52', entidad: 'TELEFONIA', usuario: 'asterisk_ari', accion: 'CALL_ANSWERED', detalle: 'Llamada 55-1234-5678 contestada en ext 1001' },
  { id: 'aud-6', hora: '07:00:00', entidad: 'AUTH', usuario: 'admin', accion: 'INICIO_SESION', detalle: 'Acceso autorizado desde estación 01' },
];

export const mockHourlyCallsStats = [
  { hora: '00:00', llamadas: 12 },
  { hora: '02:00', llamadas: 8 },
  { hora: '04:00', llamadas: 5 },
  { hora: '06:00', llamadas: 14 },
  { hora: '08:00', llamadas: 42 },
  { hora: '09:00', llamadas: 68 },
  { hora: '10:00', llamadas: 55 },
  { hora: '12:00', llamadas: 60 },
  { hora: '14:00', llamadas: 48 },
  { hora: '16:00', llamadas: 72 },
  { hora: '18:00', llamadas: 85 },
  { hora: '20:00', llamadas: 64 },
  { hora: '22:00', llamadas: 38 },
];

export const mockIncidentsByCategoryStats = [
  { name: 'Seguridad (Robo/Violencia)', count: 145, fill: '#ef4444' },
  { name: 'Emergencias Médicas', count: 110, fill: '#3b82f6' },
  { name: 'Accidentes Viales', count: 85, fill: '#f59e0b' },
  { name: 'Bomberos / Incendios', count: 32, fill: '#f97316' },
  { name: 'Protección Civil / Otros', count: 24, fill: '#10b981' },
];
