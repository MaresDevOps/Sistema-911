import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { EventsGateway } from '../events/events.gateway';

const STATUS_TO_API: Record<string, string> = {
  incoming: 'RINGING',
  answered: 'ANSWERED',
  ended: 'ENDED',
  missed: 'MISSED',
  rejected: 'REJECTED',
  failed: 'FAILED',
};
const STATUS_TO_DB: Record<string, string> = {
  ANSWERED: 'answered',
  ENDED: 'ended',
  MISSED: 'missed',
  REJECTED: 'rejected',
};

@Injectable()
export class CallsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly eventsGateway: EventsGateway,
    private readonly audit: AuditService,
  ) {}

  private extensionFromChannel(channel: string | null): string {
    if (!channel) return '';
    const match = /\/(\w+)/.exec(channel);
    return match ? match[1] : '';
  }

  private present(row: any) {
    const entrada = row.fecha_hora_entrada
      ? new Date(row.fecha_hora_entrada)
      : null;
    const year = row.incidente_fecha
      ? new Date(row.incidente_fecha).getUTCFullYear()
      : null;
    return {
      id: row.id,
      call_id: row.call_id,
      fecha: entrada ? entrada.toLocaleDateString('es-MX') : '',
      hora: entrada
        ? entrada.toLocaleTimeString('es-MX', { hour12: false })
        : '',
      numero_origen: row.caller_id || 'Desconocido',
      extension_destino: this.extensionFromChannel(row.channel),
      operador_nombre:
        row.operador_nombre || row.operador_username || 'Sin operador',
      duracion_segundos: row.duracion != null ? Number(row.duracion) : 0,
      estado: STATUS_TO_API[row.estado] || 'ENDED',
      canal_asterisk: row.channel || '',
      incidente_folio:
        row.incidente_folio != null
          ? `EMG-${year}-${String(row.incidente_folio).padStart(6, '0')}`
          : undefined,
      incidente_id: row.incidente_id || undefined,
      entrada_ts: row.fecha_hora_entrada,
    };
  }

  async findAll() {
    await this.dataSource.query(
      `UPDATE llamadas SET estado = 'missed', fecha_hora_fin = now(), updated_at = now()
       WHERE estado = 'incoming' AND fecha_hora_entrada < now() - interval '2 minutes'`,
    );
    const rows = await this.dataSource.query(
      `SELECT l.*, u.username AS operador_username, u.nombre_completo AS operador_nombre,
              i.id AS incidente_id, i.folio AS incidente_folio, i.created_at AS incidente_fecha,
              CASE
                WHEN l.fecha_hora_contestada IS NOT NULL
                  THEN EXTRACT(EPOCH FROM (COALESCE(l.fecha_hora_fin, now()) - l.fecha_hora_contestada))::int
                ELSE 0
              END AS duracion
       FROM llamadas l
       LEFT JOIN usuarios u ON u.id = l.operador_id
       LEFT JOIN incidentes i ON i.llamada_id = l.id
       ORDER BY l.fecha_hora_entrada DESC
       LIMIT 500`,
    );
    return rows.map((row: any) => this.present(row));
  }

  async registerIncoming(input: any, username: string) {
    const numero =
      typeof input?.numero_origen === 'string'
        ? input.numero_origen.trim().slice(0, 50)
        : '';
    const extension =
      typeof input?.extension_destino === 'string'
        ? input.extension_destino.trim().slice(0, 50)
        : '';
    const origen = input?.origen === 'SIP' ? 'SIP' : 'CONSOLA';
    if (!numero)
      throw new BadRequestException('El número de origen es obligatorio');

    const [existing] = await this.dataSource.query(
      `SELECT id FROM llamadas WHERE caller_id = $1 AND estado = 'incoming'
         AND fecha_hora_entrada > now() - interval '2 minutes'
       ORDER BY fecha_hora_entrada DESC LIMIT 1`,
      [numero],
    );
    const callId = `${origen === 'SIP' ? 'sip' : 'sim'}-${randomUUID()}`;
    const row =
      existing ||
      (
        await this.dataSource.query(
          `INSERT INTO llamadas (call_id, caller_id, channel, provider, estado, operador_id)
       VALUES ($1, $2, $3, $4, 'incoming', (SELECT id FROM usuarios WHERE username = $5))
       RETURNING id`,
          [
            callId,
            numero,
            `${origen}/${extension || '911'}`,
            origen === 'SIP' ? 'PJSIP' : 'CONSOLA',
            username,
          ],
        )
      )[0];

    void this.audit.record(
      'LLAMADA',
      row.id,
      'LLAMADA_ENTRANTE',
      { username },
      `Llamada entrante de ${numero} registrada en consola`,
    );
    this.eventsGateway.server?.to('staff').emit('calls:changed', { accion: 'entrante' });

    const created = await this.dataSource.query(
      `SELECT l.*, u.username AS operador_username, u.nombre_completo AS operador_nombre,
              NULL::uuid AS incidente_id, NULL::int AS incidente_folio, NULL::timestamptz AS incidente_fecha, 0 AS duracion
       FROM llamadas l LEFT JOIN usuarios u ON u.id = l.operador_id WHERE l.id = $1`,
      [row.id],
    );
    return this.present(created[0]);
  }

  async updateStatus(idOrCallId: string, status: string, username: string) {
    const dbStatus = STATUS_TO_DB[String(status || '').toUpperCase()];
    if (!dbStatus) throw new BadRequestException('Estado de llamada inválido');

    const [row] = await this.dataSource.query(
      `SELECT * FROM llamadas WHERE id::text = $1 OR call_id = $1`,
      [idOrCallId],
    );
    if (!row) throw new NotFoundException('Llamada no encontrada');

    if (dbStatus === 'answered') {
      await this.dataSource.query(
        `UPDATE llamadas SET estado = 'answered',
           fecha_hora_contestada = COALESCE(fecha_hora_contestada, now()),
           operador_id = COALESCE(operador_id, (SELECT id FROM usuarios WHERE username = $2)),
           updated_at = now()
         WHERE id = $1`,
        [row.id, username],
      );
    } else {
      await this.dataSource.query(
        `UPDATE llamadas SET estado = $2,
           fecha_hora_fin = COALESCE(fecha_hora_fin, now()), updated_at = now()
         WHERE id = $1`,
        [row.id, dbStatus],
      );
    }

    void this.audit.record(
      'LLAMADA',
      row.id,
      `LLAMADA_${String(status).toUpperCase()}`,
      { username },
      `Llamada de ${row.caller_id} marcada como ${dbStatus}`,
    );
    this.eventsGateway.server?.to('staff').emit('calls:changed', { accion: dbStatus });
    return { success: true };
  }
}
