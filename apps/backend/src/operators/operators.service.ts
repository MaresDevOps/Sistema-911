import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { normalizeRole } from '../auth/roles.guard';

@Injectable()
export class OperatorsService {
  constructor(private readonly dataSource: DataSource) {}

  async findAll() {
    const rows = await this.dataSource.query(
      `SELECT u.id, u.username, u.nombre_completo AS nombre, r.nombre AS rol, u.ultimo_acceso,
        (SELECT COUNT(*)::int FROM llamadas l WHERE l.operador_id = u.id AND l.estado = 'answered') AS llamadas_atendidas,
        EXISTS (SELECT 1 FROM llamadas l WHERE l.operador_id = u.id AND l.estado = 'answered' AND l.fecha_hora_fin IS NULL) AS en_llamada
       FROM usuarios u JOIN roles r ON r.id = u.rol_id
       WHERE u.activo
       ORDER BY u.username`,
    );
    return rows.map((row: any) => ({
      id: row.id,
      nombre: row.nombre,
      username: row.username,
      extension: '',
      rol: normalizeRole(row.rol),
      estado: row.en_llamada ? 'EN_LLAMADA' : 'DISPONIBLE',
      sip_registrado: false,
      hora_inicio_sesion: row.ultimo_acceso
        ? new Date(row.ultimo_acceso).toLocaleTimeString('es-MX', {
            hour12: false,
          })
        : '—',
      llamadas_atendidas: Number(row.llamadas_atendidas) || 0,
    }));
  }
}
