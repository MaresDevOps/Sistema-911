import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { EventsGateway } from '../events/events.gateway';
import { IncidentsService } from '../incidents/incidents.service';
import { recordUnitActivity, UNIT_ONLINE_SECONDS, UNIT_GPS_SECONDS } from './unit-presence';

@Injectable()
export class UnitsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly incidents: IncidentsService,
    private readonly eventsGateway?: EventsGateway,
    private readonly audit?: AuditService,
  ) {}

  private notify(extraIncidents = false) {
    this.eventsGateway?.server?.emit('units:changed', {});
    if (extraIncidents)
      this.eventsGateway?.server?.to('staff').emit('incidents:changed', {
        origen: 'unidad',
      });
  }

  private log(
    entidadId: string,
    accion: string,
    actor: { username?: string; id?: string },
    detalle: string,
    datosNuevos: Record<string, unknown> = {},
  ) {
    void this.audit?.record(
      'UNIDAD',
      entidadId,
      accion,
      actor,
      detalle,
      datosNuevos,
    );
  }

  private presentUnit(row: any, distancia?: number | null) {
    const types = {
      policia: 'POLICIA',
      police: 'POLICIA',
      ambulancia: 'AMBULANCIA',
      ambulance: 'AMBULANCIA',
      bomberos: 'BOMBEROS',
      fire: 'BOMBEROS',
      proteccion_civil: 'PROTECCION_CIVIL',
    };
    return {
      ...row.datos_cad,
      id: row.id,
      codigo: row.clave,
      tipo: types[row.tipo?.toLowerCase()] || row.tipo?.toUpperCase(),
      estado: row.estado === 'ocupado' ? 'ASIGNADA' : row.estado?.toUpperCase(),
      personal: row.datos_cad.personal || [],
      vehiculo: row.datos_cad.vehiculo || '',
      placa: row.datos_cad.placa || '',
      latitud: row.latitud,
      longitud: row.longitud,
      usuario_asignado: row.usuario_nombre || row.usuario_username || null,
      en_linea: row.en_linea === true,
      gps_reciente: row.gps_reciente === true,
      ultima_conexion: row.ultimo_contacto_at || null,
      ultima_ubicacion: row.ultima_ubicacion_at || null,
      presencia_verificada_en: row.presencia_verificada_en || null,
      incidente_id: row.incidente_id,
      incidente_asignado: row.incidente_id
        ? `EMG-${new Date(row.incidente_fecha).getUTCFullYear()}-${String(row.folio).padStart(6, '0')}`
        : null,
      incidente_detalle: row.incidente_id
        ? {
            folio: `EMG-${new Date(row.incidente_fecha).getUTCFullYear()}-${String(row.folio).padStart(6, '0')}`,
            tipo_incidente: row.incidente_tipo,
            prioridad: String(row.incidente_prioridad || '').toUpperCase(),
            descripcion: row.incidente_descripcion,
            direccion: row.incidente_direccion,
            municipio: row.incidente_municipio,
            telefono: row.incidente_telefono,
            ciudadano: row.incidente_ciudadano,
            estado: row.incidente_estado,
          }
        : null,
      distancia_m: distancia != null ? Math.round(distancia) : undefined,
      historial_asignaciones: row.historial_asignaciones,
      ultima_actualizacion: row.updated_at,
    };
  }

  async findAll(unidadId?: string) {
    const rows = await this.dataSource
      .query(`SELECT u.*, clock_timestamp() AS presencia_verificada_en,
      (u.ultimo_contacto_at > clock_timestamp() - INTERVAL '${UNIT_ONLINE_SECONDS} seconds'
        AND EXISTS (SELECT 1 FROM usuarios live JOIN roles lr ON lr.id=live.rol_id
          WHERE live.unidad_id=u.id AND live.activo AND lower(lr.nombre) IN ('unidad','unit'))) AS en_linea,
      (u.ultima_ubicacion_at > clock_timestamp() - INTERVAL '${UNIT_GPS_SECONDS} seconds') AS gps_reciente,
      ST_X(u.ubicacion_actual) AS longitud,
      ST_Y(u.ubicacion_actual) AS latitud, d.incidente_id, i.folio, i.created_at AS incidente_fecha,
      i.descripcion AS incidente_descripcion, i.direccion AS incidente_direccion,
      i.municipio AS incidente_municipio, i.prioridad AS incidente_prioridad, i.estado AS incidente_estado,
      t.codigo AS incidente_tipo, i.datos_cad ->> 'numero_telefono' AS incidente_telefono,
      i.datos_cad ->> 'nombre_ciudadano' AS incidente_ciudadano,
      COALESCE((SELECT jsonb_agg(jsonb_build_object(
        'folio','EMG-' || EXTRACT(YEAR FROM h.created_at AT TIME ZONE 'UTC')::text || '-' || lpad(h.folio::text,GREATEST(6,length(h.folio::text)),'0'),
        'fecha',history.fecha_asignacion,'resultado',history.estado) ORDER BY history.fecha_asignacion DESC)
        FROM incidentes_unidades history JOIN incidentes h ON h.id=history.incidente_id
        WHERE history.unidad_id=u.id),'[]'::jsonb) AS historial_asignaciones,
      usr.username AS usuario_username, usr.nombre_completo AS usuario_nombre
      FROM unidades u LEFT JOIN incidentes_unidades d ON d.unidad_id=u.id AND d.fecha_liberacion IS NULL
      AND d.estado NOT IN ('liberado','rechazado') LEFT JOIN incidentes i ON i.id=d.incidente_id
      LEFT JOIN tipos_incidente t ON t.id=i.tipo_incidente_id
      LEFT JOIN LATERAL (SELECT username,nombre_completo FROM usuarios
        WHERE unidad_id=u.id AND activo ORDER BY ultimo_acceso DESC NULLS LAST,id LIMIT 1) usr ON true
      WHERE u.eliminado_at IS NULL AND ($1::uuid IS NULL OR u.id=$1) ORDER BY u.clave`, [unidadId || null]);
    return rows.map((row) => this.presentUnit(row));
  }

  // Unidades disponibles ordenadas por cercanía al incidente (RF-16)
  async dispatchable(incidentId: string) {
    const [incident] = await this.dataSource.query(
      'SELECT id FROM incidentes WHERE id=$1',
      [incidentId],
    );
    if (!incident) throw new NotFoundException('Incidente no encontrado');
    const rows = await this.dataSource.query(
      `SELECT u.*, ST_X(u.ubicacion_actual) AS longitud,
      ST_Y(u.ubicacion_actual) AS latitud, NULL::uuid AS incidente_id, NULL::int AS folio,
      NULL::timestamptz AS incidente_fecha, '[]'::jsonb AS historial_asignaciones,
      ST_Distance(u.ubicacion_actual::geography, i.ubicacion::geography) AS distancia_m
      FROM unidades u CROSS JOIN incidentes i
      WHERE i.id=$1 AND u.eliminado_at IS NULL AND u.estado='disponible'
      AND NOT EXISTS (SELECT 1 FROM incidentes_unidades d WHERE d.unidad_id=u.id
        AND d.fecha_liberacion IS NULL AND d.estado NOT IN ('liberado','rechazado'))
      ORDER BY distancia_m ASC NULLS LAST, u.clave`,
      [incidentId],
    );
    return rows.map((row) => this.presentUnit(row, row.distancia_m));
  }
  private validate(input: any) {
    if (
      !input ||
      typeof input.codigo !== 'string' ||
      !/^[A-Z0-9-]{2,50}$/i.test(input.codigo) ||
      !['POLICIA', 'AMBULANCIA', 'BOMBEROS', 'PROTECCION_CIVIL'].includes(
        input.tipo,
      )
    )
      throw new BadRequestException('Código o tipo inválido');
    for (const field of ['vehiculo', 'placa'])
      if (
        input[field] != null &&
        (typeof input[field] !== 'string' || input[field].length > 255)
      )
        throw new BadRequestException(`Campo inválido: ${field}`);
    if (
      input.personal != null &&
      (!Array.isArray(input.personal) ||
        input.personal.length > 50 ||
        input.personal.some(
          (name: any) => typeof name !== 'string' || name.length > 150,
        ))
    )
      throw new BadRequestException('Personal inválido');
    const { latitud, longitud } = input;
    if (
      (latitud != null || longitud != null) &&
      (!Number.isFinite(latitud) ||
        !Number.isFinite(longitud) ||
        Math.abs(latitud) > 90 ||
        Math.abs(longitud) > 180)
    )
      throw new BadRequestException('Coordenadas inválidas');
    return { latitud, longitud };
  }
  async create(input: any, actor?: { username?: string; id?: string }) {
    const { latitud, longitud } = this.validate(input);
    try {
      const [row] = await this.dataSource.query(
        `INSERT INTO unidades(clave,tipo,datos_cad,ubicacion_actual)
        VALUES($1,$2,$3::jsonb,CASE WHEN $4::double precision IS NULL THEN NULL ELSE ST_SetSRID(ST_MakePoint($5,$4),4326) END) RETURNING id`,
        [
          input.codigo.toUpperCase(),
          input.tipo.toLowerCase(),
          JSON.stringify({
            vehiculo: input.vehiculo || '',
            placa: input.placa || '',
            personal: input.personal || [],
          }),
          latitud ?? null,
          longitud ?? null,
        ],
      );
      const unit = (await this.findAll()).find((unit) => unit.id === row.id);
      this.notify();
      this.log(
        row.id,
        'CREAR_UNIDAD',
        actor || {},
        `Unidad ${input.codigo.toUpperCase()} registrada (${input.tipo})`,
        { codigo: input.codigo.toUpperCase() },
      );
      return unit;
    } catch (error) {
      if (error.code === '23505')
        throw new ConflictException('Ya existe una unidad con ese código');
      throw error;
    }
  }

  async update(
    id: string,
    input: any,
    actor?: { username?: string; id?: string },
  ) {
    const allowed = [
      'codigo',
      'tipo',
      'vehiculo',
      'placa',
      'personal',
      'latitud',
      'longitud',
    ];
    if (
      !input ||
      typeof input !== 'object' ||
      Array.isArray(input) ||
      Object.keys(input).some((key) => !allowed.includes(key))
    )
      throw new BadRequestException('Campo no editable');
    try {
      const result = await this.dataSource.transaction(async (manager) => {
        const [row] = await manager.query(
          'SELECT * FROM unidades WHERE id=$1 AND eliminado_at IS NULL FOR UPDATE',
          [id],
        );
        if (!row) throw new NotFoundException('Unidad no encontrada');
        const map = {
          policia: 'POLICIA',
          ambulancia: 'AMBULANCIA',
          bomberos: 'BOMBEROS',
          proteccion_civil: 'PROTECCION_CIVIL',
        };
        const merged = {
          ...row.datos_cad,
          codigo: row.clave,
          tipo: map[row.tipo] || row.tipo.toUpperCase(),
          ...input,
        };
        this.validate(merged);
        if (
          input.tipo &&
          input.tipo !== map[row.tipo] &&
          !['disponible', 'fuera_de_servicio'].includes(row.estado)
        )
          throw new ConflictException(
            'Libera la unidad antes de cambiar su tipo',
          );
        await manager.query(
          `UPDATE unidades SET clave=$2,tipo=$3,datos_cad=$4::jsonb,updated_at=NOW() WHERE id=$1`,
          [
            id,
            merged.codigo.toUpperCase(),
            merged.tipo.toLowerCase(),
            JSON.stringify({
              vehiculo: merged.vehiculo || '',
              placa: merged.placa || '',
              personal: merged.personal || [],
            }),
          ],
        );
        let position: { latitud: any; longitud: any } | null = null;
        if (
          Object.prototype.hasOwnProperty.call(input, 'latitud') ||
          Object.prototype.hasOwnProperty.call(input, 'longitud')
        ) {
          const { latitud, longitud } = this.validate({
            ...merged,
            latitud: input.latitud,
            longitud: input.longitud,
          });
          await manager.query(
            `UPDATE unidades SET ubicacion_actual=CASE WHEN $2::double precision IS NULL THEN NULL ELSE ST_SetSRID(ST_MakePoint($3,$2),4326) END, ultima_actualizacion_gps=NOW() WHERE id=$1`,
            [id, latitud ?? null, longitud ?? null],
          );
          position = { latitud: latitud ?? null, longitud: longitud ?? null };
        }
        return { clave: merged.codigo.toUpperCase(), position };
      });
      const unit = (await this.findAll()).find((unit) => unit.id === id);
      this.notify();
      if (result.position) {
        this.eventsGateway?.server?.to('staff').emit('unit:location', {
          id,
          latitud: result.position.latitud,
          longitud: result.position.longitud,
        });
      }
      this.log(
        id,
        'ACTUALIZAR_UNIDAD',
        actor || {},
        `Unidad ${result.clave} actualizada`,
        { codigo: result.clave },
      );
      return unit;
    } catch (error) {
      if (error.code === '23505')
        throw new ConflictException('Ese código de unidad ya existe');
      throw error;
    }
  }
  async remove(id: string, actor?: { username?: string; id?: string }) {
    const clave = await this.dataSource.transaction(async (manager) => {
      const [unit] = await manager.query(
        'SELECT * FROM unidades WHERE id=$1 AND eliminado_at IS NULL FOR UPDATE',
        [id],
      );
      if (!unit) throw new NotFoundException('Unidad no encontrada');
      const active = await manager.query(
        `SELECT id FROM incidentes_unidades WHERE unidad_id=$1 AND fecha_liberacion IS NULL AND estado NOT IN ('liberado','rechazado')`,
        [id],
      );
      if (
        active.length ||
        !['disponible', 'fuera_de_servicio'].includes(unit.estado)
      )
        throw new ConflictException(
          'Libera la unidad de su despacho antes de eliminarla',
        );
      await manager.query(
        "UPDATE unidades SET eliminado_at=NOW(),estado='fuera_de_servicio',updated_at=NOW() WHERE id=$1",
        [id],
      );
      return unit.clave as string;
    });
    this.notify();
    this.log(
      id,
      'ELIMINAR_UNIDAD',
      actor || {},
      `Unidad ${clave} dada de baja`,
      { codigo: clave },
    );
    return { success: true };
  }

  async dispatch(
    incidentId: string,
    unitId: string,
    release: boolean,
    username: string,
  ) {
    let unitClave = '';
    await this.dataSource.transaction(async (manager) => {
      const [incident] = await manager.query(
        'SELECT * FROM incidentes WHERE id=$1 FOR UPDATE',
        [incidentId],
      );
      if (!incident) throw new NotFoundException('Incidente no encontrado');
      const [unit] = await manager.query(
        'SELECT * FROM unidades WHERE id=$1 FOR UPDATE',
        [unitId],
      );
      if (!unit || unit.eliminado_at)
        throw new NotFoundException('Unidad no encontrada');
      unitClave = unit.clave;
      const active = await manager.query(
        `SELECT * FROM incidentes_unidades WHERE
        (incidente_id=$1 OR unidad_id=$2) AND fecha_liberacion IS NULL AND estado NOT IN ('liberado','rechazado')`,
        [incidentId, unitId],
      );
      if (release) {
        if (
          !active.some(
            (row) =>
              row.incidente_id === incidentId && row.unidad_id === unitId,
          )
        )
          throw new ConflictException(
            'La unidad no está asignada a este incidente',
          );
        await manager.query(
          `UPDATE incidentes_unidades SET estado='liberado',fecha_liberacion=NOW(),updated_at=NOW()
          WHERE incidente_id=$1 AND unidad_id=$2`,
          [incidentId, unitId],
        );
        await manager.query(
          "UPDATE unidades SET estado='disponible',updated_at=NOW() WHERE id=$1",
          [unitId],
        );
      } else {
        if (['finalizado', 'cancelado'].includes(incident.estado))
          throw new ConflictException('El incidente ya está cerrado');
        if (unit.estado !== 'disponible' || active.length)
          throw new ConflictException(
            'La unidad o el incidente ya tienen una asignación activa',
          );
        await manager.query(
          `INSERT INTO incidentes_unidades(incidente_id,unidad_id) VALUES($1,$2)
          ON CONFLICT(incidente_id,unidad_id) DO UPDATE SET estado='asignado',fecha_asignacion=NOW(),
          fecha_aceptacion=NULL,fecha_llegada=NULL,fecha_liberacion=NULL,updated_at=NOW()`,
          [incidentId, unitId],
        );
        await manager.query(
          "UPDATE unidades SET estado='asignada',updated_at=NOW() WHERE id=$1",
          [unitId],
        );
      }
      const status = release ? 'OPERADOR_ASIGNADO' : 'UNIDAD_ASIGNADA';
      const details = {
        ...incident.datos_cad,
        timeline: [
          ...(incident.datos_cad.timeline || []),
          {
            id: randomUUID(),
            stage: status,
            timestamp: new Date().toISOString(),
            user: username,
            description: `Unidad ${unit.clave} ${release ? 'liberada' : 'asignada'}`,
          },
        ],
      };
      await manager.query(
        'UPDATE incidentes SET estado=$2,datos_cad=$3::jsonb,updated_at=NOW() WHERE id=$1',
        [
          incidentId,
          release ? 'en_atencion' : 'despachado',
          JSON.stringify(details),
        ],
      );
    });
    const result = {
      incident: await this.incidents.findOne(incidentId),
      units: await this.findAll(),
    };
    this.notify(true);
    this.log(
      unitId,
      release ? 'LIBERAR_UNIDAD' : 'ASIGNAR_UNIDAD',
      { username },
      `Unidad ${unitClave} ${release ? 'liberada del' : 'asignada al'} incidente ${result.incident.folio}`,
      {
        folio: result.incident.folio,
        unidad_id: unitId,
        incidente_id: incidentId,
      },
    );
    void this.audit?.record(
      'INCIDENTE',
      incidentId,
      release ? 'LIBERAR_UNIDAD' : 'ASIGNAR_UNIDAD',
      { username },
      `Unidad ${unitClave} ${release ? 'liberada' : 'asignada'} en ${result.incident.folio}`,
      { folio: result.incident.folio },
    );
    return result;
  }

  async changeStatus(id: string, status: string, username: string, requireAcceptance = false) {
    if (
      ![
        'DISPONIBLE',
        'ASIGNADA',
        'EN_CAMINO',
        'EN_SITIO',
        'FUERA_DE_SERVICIO',
      ].includes(status)
    )
      throw new BadRequestException('Estado inválido');
    const [assignment] = await this.dataSource.query(
      `SELECT incidente_id,fecha_aceptacion FROM incidentes_unidades WHERE unidad_id=$1
      AND fecha_liberacion IS NULL AND estado NOT IN ('liberado','rechazado')`,
      [id],
    );
    if (assignment) {
      if (requireAcceptance && !assignment.fecha_aceptacion)
        throw new ConflictException('Acepta el despacho antes de cambiar el estado');
      if (!['EN_CAMINO', 'EN_SITIO'].includes(status))
        throw new ConflictException(
          'Libera la unidad desde el incidente antes de cambiar su disponibilidad',
        );
      await this.incidents.changeStatus(
        assignment.incidente_id,
        status,
        username,
      );
    } else {
      if (!['DISPONIBLE', 'FUERA_DE_SERVICIO'].includes(status))
        throw new ConflictException('Asigna primero la unidad a un incidente');
      const clave = await this.dataSource.transaction(async (manager) => {
        const [unit] = await manager.query(
          'SELECT * FROM unidades WHERE id=$1 FOR UPDATE',
          [id],
        );
        if (!unit || unit.eliminado_at)
          throw new NotFoundException('Unidad no encontrada');
        const active = await manager.query(
          `SELECT id FROM incidentes_unidades WHERE unidad_id=$1 AND fecha_liberacion IS NULL AND estado NOT IN ('liberado','rechazado')`,
          [id],
        );
        if (active.length)
          throw new ConflictException('La unidad acaba de ser asignada');
        await manager.query(
          'UPDATE unidades SET estado=$2,updated_at=NOW() WHERE id=$1',
          [id, status.toLowerCase()],
        );
        return unit.clave as string;
      });
      this.notify();
      this.log(
        id,
        'CAMBIO_ESTADO_UNIDAD',
        { username },
        `Unidad ${clave} → ${status}`,
        { codigo: clave, estado: status },
      );
      return this.findAll();
    }
    this.notify(true);
    this.log(id, 'CAMBIO_ESTADO_UNIDAD', { username }, `Unidad → ${status}`, {
      estado: status,
    });
    return this.findAll();
  }

  async recordActivity(unidadId: string, userId: string, location = false) {
    await recordUnitActivity(this.dataSource, unidadId, userId, location);
  }

  async findMine(unidadId: string) {
    const unit = (await this.findAll(unidadId)).find((u: any) => u.id === unidadId);
    if (!unit) throw new NotFoundException('La unidad asignada no existe');
    return unit;
  }

  // Aceptar o rechazar un despacho pendiente (app de unidades)
  async respondAssignment(id: string, accept: boolean, username: string) {
    const [asg] = await this.dataSource.query(
      `SELECT id, incidente_id FROM incidentes_unidades WHERE unidad_id=$1
      AND fecha_liberacion IS NULL AND estado='asignado'`,
      [id],
    );
    if (!asg)
      throw new ConflictException('No hay un despacho pendiente de respuesta');
    if (accept) {
      await this.dataSource.query(
        `UPDATE incidentes_unidades SET estado='aceptado',fecha_aceptacion=NOW(),updated_at=NOW() WHERE id=$1`,
        [asg.id],
      );
    } else {
      await this.dataSource.transaction(async (manager) => {
        await manager.query(
          `UPDATE incidentes_unidades SET estado='rechazado',fecha_liberacion=NOW(),updated_at=NOW() WHERE id=$1`,
          [asg.id],
        );
        await manager.query(
          `UPDATE unidades SET estado='disponible',updated_at=NOW() WHERE id=$1`,
          [id],
        );
      });
    }
    this.log(
      id,
      accept ? 'DESPACHO_ACEPTADO' : 'DESPACHO_RECHAZADO',
      { username },
      `Unidad ${accept ? 'aceptó' : 'rechazó'} el despacho`,
      { aceptado: accept },
    );
    this.notify(true);
    return { success: true, resultado: accept ? 'aceptado' : 'rechazado' };
  }
}
