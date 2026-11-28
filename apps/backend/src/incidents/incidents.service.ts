import { randomUUID } from 'crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { EventsGateway } from '../events/events.gateway';

const CATEGORIES = [
  'POLICIA',
  'EMERGENCIA_MEDICA',
  'BOMBEROS',
  'ACCIDENTE',
  'VIOLENCIA',
  'ROBO',
  'INCENDIO',
  'PROTECCION_CIVIL',
  'OTRO',
];
const SELECT = `SELECT i.*, t.codigo AS categoria_codigo, t.nombre AS categoria_nombre,
  ST_X(i.ubicacion) AS longitud, ST_Y(i.ubicacion) AS latitud,
  (SELECT u.clave FROM incidentes_unidades d JOIN unidades u ON u.id=d.unidad_id
    WHERE d.incidente_id=i.id AND d.fecha_liberacion IS NULL AND d.estado NOT IN ('liberado','rechazado') LIMIT 1) AS unidad_asignada,
  (SELECT d.unidad_id FROM incidentes_unidades d WHERE d.incidente_id=i.id
    AND d.fecha_liberacion IS NULL AND d.estado NOT IN ('liberado','rechazado') LIMIT 1) AS unidad_id
  FROM incidentes i JOIN tipos_incidente t ON t.id = i.tipo_incidente_id`;
const LEGACY_CATEGORIES = {
  'MED-01': 'EMERGENCIA_MEDICA',
  'SEG-01': 'ROBO',
  'SEG-02': 'POLICIA',
  'INC-01': 'INCENDIO',
  'VIA-01': 'ACCIDENTE',
};
const STATES = {
  recibido: 'CREADO',
  en_atencion: 'OPERADOR_ASIGNADO',
  despachado: 'UNIDAD_ASIGNADA',
  en_ruta: 'EN_CAMINO',
  en_sitio: 'EN_SITIO',
  finalizado: 'RESUELTO',
  cancelado: 'CANCELADO',
};

@Injectable()
export class IncidentsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly eventsGateway?: EventsGateway,
    private readonly audit?: AuditService,
  ) {}

  private notify(payload: Record<string, unknown> = {}) {
    this.eventsGateway?.server?.to('staff').emit('incidents:changed', payload);
    this.eventsGateway?.server?.emit('units:changed', {});
  }

  private log(
    entidadId: string,
    accion: string,
    username: string,
    detalle: string,
    datosNuevos: Record<string, unknown> = {},
  ) {
    void this.audit?.record(
      'INCIDENTE',
      entidadId,
      accion,
      { username },
      detalle,
      datosNuevos,
    );
  }

  private present(row: any) {
    const year = new Date(row.created_at).getUTCFullYear();
    return {
      ...row.datos_cad,
      id: row.id,
      folio: `EMG-${year}-${String(row.folio).padStart(6, '0')}`,
      tipo_incidente:
        LEGACY_CATEGORIES[row.categoria_codigo] || row.categoria_codigo,
      prioridad: row.prioridad.toUpperCase(),
      descripcion: row.descripcion,
      estado: STATES[row.estado] || row.estado,
      municipio: row.municipio,
      latitud: row.latitud,
      longitud: row.longitud,
      operador_id: row.operador_id,
      llamada_id: row.llamada_id,
      unidad_asignada: row.unidad_asignada,
      unidad_id: row.unidad_id,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  async findAll() {
    const rows = await this.dataSource.query(
      `${SELECT} ORDER BY i.created_at DESC`,
    );
    return rows.map((row) => this.present(row));
  }

  async findOne(id: string, unidadId?: string) {
    const rows = await this.dataSource.query(`${SELECT} WHERE i.id = $1
      AND ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM incidentes_unidades scope
        WHERE scope.incidente_id=i.id AND scope.unidad_id=$2 AND scope.fecha_liberacion IS NULL
        AND scope.estado NOT IN ('liberado','rechazado')))`, [id, unidadId || null]);
    if (!rows.length) throw new NotFoundException('Incidente no encontrado');
    return this.present(rows[0]);
  }

  private validate(input: any) {
    if (
      !input ||
      !CATEGORIES.includes(input.tipo_incidente) ||
      !['CRITICA', 'ALTA', 'MEDIA', 'BAJA'].includes(input.prioridad)
    ) {
      throw new BadRequestException('Categoría o prioridad inválida');
    }
    const fields = [
      'numero_telefono',
      'nombre_ciudadano',
      'descripcion',
      'municipio',
      'colonia',
      'calle',
      'numero',
      'codigo_postal',
      'referencias',
      'llamada_id',
      'ubicacion_origen',
      'ubicacion_capturada_en',
    ];
    const data: Record<string, any> = {};
    for (const field of fields) {
      if (
        input[field] != null &&
        (typeof input[field] !== 'string' ||
          input[field].length > (field === 'descripcion' ? 10000 : 255))
      ) {
        throw new BadRequestException(`Campo inválido: ${field}`);
      }
      data[field] = typeof input[field] === 'string' ? input[field].trim() : '';
    }
    if (!data.descripcion || !data.numero_telefono)
      throw new BadRequestException('Teléfono y descripción son obligatorios');
    if (
      data.ubicacion_origen &&
      !['MAPA', 'CONSOLA'].includes(data.ubicacion_origen)
    ) {
      throw new BadRequestException('Origen de ubicación inválido');
    }
    const precision = input.ubicacion_precision_metros;
    if (
      precision != null &&
      (!Number.isFinite(precision) || precision < 0 || precision > 100000)
    ) {
      throw new BadRequestException('Precisión de ubicación inválida');
    }
    const { latitud, longitud } = input;
    if (
      (latitud != null || longitud != null) &&
      (!Number.isFinite(latitud) ||
        !Number.isFinite(longitud) ||
        Math.abs(latitud) > 90 ||
        Math.abs(longitud) > 180)
    ) {
      throw new BadRequestException('Coordenadas inválidas');
    }
    if (precision != null) data.ubicacion_precision_metros = precision;
    return { data, latitud, longitud };
  }

  async create(input: any, username: string) {
    const { data, latitud, longitud } = this.validate(input);
    const id = await this.dataSource.transaction(async (manager) => {
      const [category] = await manager.query(
        `INSERT INTO tipos_incidente (codigo, nombre)
        VALUES ($1, $1) ON CONFLICT (codigo) DO UPDATE SET codigo = EXCLUDED.codigo RETURNING id`,
        [input.tipo_incidente],
      );
      const [row] = await manager.query(
        `INSERT INTO incidentes
        (tipo_incidente_id, prioridad, descripcion, direccion, municipio, ubicacion, datos_cad)
        VALUES ($1, $2, $3, $4, $5,
          CASE WHEN $6::double precision IS NULL THEN NULL ELSE ST_SetSRID(ST_MakePoint($7, $6), 4326) END, $8::jsonb)
        RETURNING id`,
        [
          category.id,
          input.prioridad.toLowerCase(),
          data.descripcion,
          [data.calle, data.numero, data.colonia]
            .filter(Boolean)
            .join(', ')
            .slice(0, 255),
          data.municipio,
          latitud ?? null,
          longitud ?? null,
          JSON.stringify({
            ...data,
            operador_nombre: username,
            notas: [],
            timeline: [this.event('CREADO', 'Incidente registrado', username)],
          }),
        ],
      );
      await manager.query(
        `UPDATE incidentes SET
          llamada_id = (SELECT id FROM llamadas WHERE call_id = $2 OR id::text = $2),
          operador_id = (SELECT id FROM usuarios WHERE username = $3)
        WHERE id = $1`,
        [row.id, data.llamada_id || '', username],
      );
      return row.id;
    });
    const incident = await this.findOne(id);
    this.notify({ accion: 'creado', id: incident.id, folio: incident.folio });
    this.log(
      id,
      'CREAR_INCIDENTE',
      username,
      `Folio generado ${incident.folio} (${incident.tipo_incidente})`,
      { folio: incident.folio },
    );
    return incident;
  }
  private event(stage: string, description: string, user: string) {
    return {
      id: randomUUID(),
      stage,
      description,
      user,
      timestamp: new Date().toISOString(),
    };
  }

  async update(id: string, input: any, username: string) {
    if (!input || typeof input !== 'object' || Array.isArray(input))
      throw new BadRequestException('Datos inválidos');
    const allowed = [
      'numero_telefono',
      'nombre_ciudadano',
      'tipo_incidente',
      'prioridad',
      'descripcion',
      'municipio',
      'colonia',
      'calle',
      'numero',
      'codigo_postal',
      'referencias',
      'latitud',
      'longitud',
      'ubicacion_origen',
      'ubicacion_precision_metros',
      'ubicacion_capturada_en',
    ];
    if (Object.keys(input).some((key) => !allowed.includes(key)))
      throw new BadRequestException('Campo no editable');
    await this.dataSource.transaction(async (manager) => {
      const [row] = await manager.query(
        'SELECT * FROM incidentes WHERE id=$1 FOR UPDATE',
        [id],
      );
      if (!row) throw new NotFoundException('Incidente no encontrado');
      if (['finalizado', 'cancelado'].includes(row.estado))
        throw new ConflictException('El incidente está cerrado');
      const [current] = await manager.query(`${SELECT} WHERE i.id=$1`, [id]);
      const merged = { ...this.present(current), ...input };
      const { data, latitud, longitud } = this.validate(merged);
      const [category] = await manager.query(
        `INSERT INTO tipos_incidente(codigo,nombre) VALUES($1,$1)
        ON CONFLICT(codigo) DO UPDATE SET codigo=EXCLUDED.codigo RETURNING id`,
        [merged.tipo_incidente],
      );
      const details = {
        ...row.datos_cad,
        ...data,
        timeline: [
          ...(row.datos_cad.timeline || []),
          this.event(
            STATES[row.estado] || row.estado,
            'Datos actualizados',
            username,
          ),
        ],
      };
      await manager.query(
        `UPDATE incidentes SET tipo_incidente_id=$2, prioridad=$3, descripcion=$4,
        municipio=$5, direccion=$6, ubicacion=CASE WHEN $7::double precision IS NULL THEN NULL
        ELSE ST_SetSRID(ST_MakePoint($8,$7),4326) END, datos_cad=$9::jsonb, updated_at=NOW() WHERE id=$1`,
        [
          id,
          category.id,
          merged.prioridad.toLowerCase(),
          data.descripcion,
          data.municipio,
          [data.calle, data.numero, data.colonia]
            .filter(Boolean)
            .join(', ')
            .slice(0, 255),
          latitud ?? null,
          longitud ?? null,
          JSON.stringify(details),
        ],
      );
    });
    const incident = await this.findOne(id);
    this.notify({
      accion: 'actualizado',
      id: incident.id,
      folio: incident.folio,
    });
    this.log(
      id,
      'ACTUALIZAR_INCIDENTE',
      username,
      `Datos del incidente ${incident.folio} actualizados`,
      { folio: incident.folio },
    );
    return incident;
  }

  private async requireUnitAssignment(manager: any, incidentId: string, unidadId: string, completion = false) {
    const [assignment] = await manager.query(
      `SELECT d.id,d.fecha_aceptacion,u.estado FROM incidentes_unidades d JOIN unidades u ON u.id=d.unidad_id
       WHERE d.incidente_id=$1 AND d.unidad_id=$2 AND d.fecha_liberacion IS NULL
       AND d.estado NOT IN ('liberado','rechazado') AND u.eliminado_at IS NULL FOR UPDATE OF d,u`,
      [incidentId, unidadId],
    );
    if (!assignment) throw new ForbiddenException('El incidente no está asignado a tu unidad');
    if (completion && (!assignment.fecha_aceptacion || assignment.estado !== 'en_sitio'))
      throw new ConflictException('Acepta el despacho y marca EN_SITIO antes de finalizar');
  }

  async addNote(id: string, text: unknown, username: string, unidadId?: string) {
    if (typeof text !== 'string' || !text.trim() || text.length > 10000)
      throw new BadRequestException('Nota inválida');
    await this.dataSource.transaction(async (manager) => {
      const [row] = await manager.query(
        'SELECT * FROM incidentes WHERE id=$1 FOR UPDATE',
        [id],
      );
      if (!row) throw new NotFoundException('Incidente no encontrado');
      if (unidadId) await this.requireUnitAssignment(manager, id, unidadId);
      const details = {
        ...row.datos_cad,
        notas: [
          ...(row.datos_cad.notas || []),
          `${new Date().toISOString()} - ${username}: ${text.trim()}`,
        ],
        timeline: [
          ...(row.datos_cad.timeline || []),
          this.event(
            STATES[row.estado] || row.estado,
            `Nota: ${text.trim()}`,
            username,
          ),
        ],
      };
      await manager.query(
        'UPDATE incidentes SET datos_cad=$2::jsonb,updated_at=NOW() WHERE id=$1',
        [id, JSON.stringify(details)],
      );
    });
    const incident = await this.findOne(id);
    this.notify({ accion: 'nota', id: incident.id, folio: incident.folio });
    this.log(
      id,
      'AGREGAR_NOTA',
      username,
      `Nota agregada a ${incident.folio}: ${(text as string).trim().slice(0, 120)}`,
      { folio: incident.folio },
    );
    return incident;
  }

  async changeStatus(id: string, status: string, username: string, unidadId?: string) {
    if (unidadId && status !== 'RESUELTO')
      throw new ForbiddenException('La unidad solo puede finalizar su incidente asignado');
    const map = {
      CREADO: 'recibido',
      OPERADOR_ASIGNADO: 'en_atencion',
      UNIDAD_ASIGNADA: 'despachado',
      EN_CAMINO: 'en_ruta',
      EN_SITIO: 'en_sitio',
      RESUELTO: 'finalizado',
      CANCELADO: 'cancelado',
    };
    if (!Object.prototype.hasOwnProperty.call(map, status))
      throw new BadRequestException('Estado inválido');
    await this.dataSource.transaction(async (manager) => {
      const [row] = await manager.query(
        'SELECT * FROM incidentes WHERE id=$1 FOR UPDATE',
        [id],
      );
      if (!row) throw new NotFoundException('Incidente no encontrado');
      if (unidadId) await this.requireUnitAssignment(manager, id, unidadId, true);
      if (row.estado === map[status]) return;
      if (['finalizado', 'cancelado'].includes(row.estado))
        throw new ConflictException('El incidente ya está cerrado');
      const transitions = {
        recibido: ['OPERADOR_ASIGNADO', 'RESUELTO', 'CANCELADO'],
        en_atencion: ['RESUELTO', 'CANCELADO'],
        despachado: ['EN_CAMINO', 'EN_SITIO', 'RESUELTO', 'CANCELADO'],
        en_ruta: ['EN_SITIO', 'RESUELTO', 'CANCELADO'],
        en_sitio: ['RESUELTO', 'CANCELADO'],
      };
      if (!(transitions[row.estado] || []).includes(status))
        throw new ConflictException(
          'Transición no permitida; asigna o libera la unidad desde despacho',
        );
      const assignments = await manager.query(
        `SELECT unidad_id FROM incidentes_unidades WHERE incidente_id=$1
        AND fecha_liberacion IS NULL AND estado NOT IN ('liberado','rechazado')`,
        [id],
      );
      for (const assignment of assignments) {
        await manager.query('SELECT id FROM unidades WHERE id=$1 FOR UPDATE', [
          assignment.unidad_id,
        ]);
        const closed = ['RESUELTO', 'CANCELADO'].includes(status);
        await manager.query(
          'UPDATE unidades SET estado=$2,updated_at=NOW() WHERE id=$1',
          [assignment.unidad_id, closed ? 'disponible' : status.toLowerCase()],
        );
        await manager.query(
          `UPDATE incidentes_unidades SET estado=$3::varchar,updated_at=NOW(),
          fecha_liberacion=CASE WHEN $4 THEN NOW() ELSE fecha_liberacion END,
          fecha_llegada=CASE WHEN $3::varchar='en_sitio' THEN NOW() ELSE fecha_llegada END
          WHERE incidente_id=$1 AND unidad_id=$2`,
          [id, assignment.unidad_id, closed ? 'liberado' : map[status], closed],
        );
      }
      const details = {
        ...row.datos_cad,
        timeline: [
          ...(row.datos_cad.timeline || []),
          this.event(status, `Estado actualizado a ${status}`, username),
        ],
      };
      await manager.query(
        'UPDATE incidentes SET estado=$2,datos_cad=$3::jsonb,updated_at=NOW() WHERE id=$1',
        [id, map[status], JSON.stringify(details)],
      );
    });
    const incident = await this.findOne(id);
    this.notify({
      accion: 'estado',
      id: incident.id,
      folio: incident.folio,
      estado: status,
    });
    this.eventsGateway?.server?.emit('units:changed', { origen: 'incidente' });
    this.log(
      id,
      'CAMBIO_ESTADO',
      username,
      `Incidente ${incident.folio} → ${status}`,
      { folio: incident.folio, estado: status },
    );
    return incident;
  }
}
