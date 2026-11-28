import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { EventsGateway } from '../events/events.gateway';

export interface AuditActor {
  id?: string;
  username?: string;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly eventsGateway: EventsGateway,
  ) {}

  async record(
    entidad: string,
    entidadId: string,
    accion: string,
    actor: AuditActor,
    detalle: string,
    datosNuevos: Record<string, unknown> = {},
    datosAnteriores?: Record<string, unknown>,
  ) {
    try {
      await this.dataSource.query(
        `INSERT INTO auditoria_eventos (entidad, entidad_id, accion, usuario_id, datos_anteriores, datos_nuevos)
         VALUES ($1, $2, $3, COALESCE($4::uuid, (SELECT id FROM usuarios WHERE username = $5)), $6::jsonb, $7::jsonb)`,
        [
          entidad,
          entidadId,
          accion,
          actor.id ?? null,
          actor.username ?? null,
          datosAnteriores ? JSON.stringify(datosAnteriores) : null,
          JSON.stringify({ detalle, ...datosNuevos }),
        ],
      );
      this.eventsGateway.server?.to('supervisors').emit('audit:changed', { entidad, accion });
    } catch (error: any) {
      this.logger.warn(
        `No se pudo registrar evento de auditoría '${accion}': ${error?.message || error}`,
      );
    }
  }

  async findAll(limit = 200) {
    const safeLimit = Math.min(Math.max(Number(limit) || 200, 1), 500);
    const rows = await this.dataSource.query(
      `SELECT a.id, a.entidad, a.accion, a.created_at, u.username AS usuario,
              a.datos_nuevos ->> 'detalle' AS detalle
       FROM auditoria_eventos a
       LEFT JOIN usuarios u ON u.id = a.usuario_id
       ORDER BY a.created_at DESC
       LIMIT $1`,
      [safeLimit],
    );
    return rows.map((row: any) => ({
      id: row.id,
      hora: new Date(row.created_at).toLocaleString('es-MX', { hour12: false }),
      entidad: String(row.entidad || '').toUpperCase(),
      usuario: row.usuario || 'sistema',
      accion: row.accion,
      detalle: row.detalle || '',
      created_at: row.created_at,
    }));
  }
}
