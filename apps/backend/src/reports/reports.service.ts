import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class ReportsService {
  constructor(private readonly dataSource: DataSource) {}

  async summary() {
    const [
      categories,
      priorities,
      statuses,
      totals,
      callsByDay,
      callsByHour,
      averages,
      callsTotals,
    ] = await Promise.all([
      this.dataSource.query(
        `SELECT t.codigo, t.nombre, COUNT(*)::int AS total
           FROM incidentes i JOIN tipos_incidente t ON t.id = i.tipo_incidente_id
           GROUP BY t.codigo, t.nombre ORDER BY total DESC`,
      ),
      this.dataSource.query(
        `SELECT prioridad, COUNT(*)::int AS total FROM incidentes GROUP BY prioridad`,
      ),
      this.dataSource.query(
        `SELECT estado, COUNT(*)::int AS total FROM incidentes GROUP BY estado`,
      ),
      this.dataSource.query(
        `SELECT COUNT(*)::int AS total,
                  COUNT(*) FILTER (WHERE estado = 'finalizado')::int AS resueltos,
                  COUNT(*) FILTER (WHERE estado = 'cancelado')::int AS cancelados,
                  COUNT(*) FILTER (WHERE estado NOT IN ('finalizado','cancelado'))::int AS abiertos
           FROM incidentes`,
      ),
      this.dataSource.query(
        `SELECT d::date AS dia, COUNT(l.id)::int AS total
           FROM generate_series(current_date - 6, current_date, '1 day'::interval) d
           LEFT JOIN llamadas l ON l.fecha_hora_entrada::date = d::date
           GROUP BY d::date ORDER BY d::date`,
      ),
      this.dataSource.query(
        `SELECT date_trunc('hour', fecha_hora_entrada) AS hora, COUNT(*)::int AS total
           FROM llamadas
           WHERE fecha_hora_entrada > now() - interval '24 hours'
           GROUP BY 1 ORDER BY 1`,
      ),
      this.dataSource.query(
        `SELECT
             (SELECT AVG(EXTRACT(EPOCH FROM (fecha_hora_contestada - fecha_hora_entrada)))
              FROM llamadas WHERE fecha_hora_contestada IS NOT NULL) AS segundos_respuesta,
             (SELECT AVG(EXTRACT(EPOCH FROM (d.fecha_asignacion - i.created_at)))
              FROM incidentes_unidades d JOIN incidentes i ON i.id = d.incidente_id) AS segundos_despacho`,
      ),
      this.dataSource.query(
        `SELECT COUNT(*)::int AS total,
                  COUNT(*) FILTER (WHERE fecha_hora_entrada::date = current_date)::int AS hoy
           FROM llamadas`,
      ),
    ]);

    return {
      incidentes_por_categoria: categories,
      incidentes_por_prioridad: priorities,
      incidentes_por_estado: statuses,
      incidentes: totals[0] || {
        total: 0,
        resueltos: 0,
        cancelados: 0,
        abiertos: 0,
      },
      llamadas_por_dia: callsByDay,
      llamadas_por_hora: callsByHour,
      promedios: {
        respuesta_segundos:
          averages[0]?.segundos_respuesta != null
            ? Number(averages[0].segundos_respuesta)
            : null,
        despacho_segundos:
          averages[0]?.segundos_despacho != null
            ? Number(averages[0].segundos_despacho)
            : null,
      },
      llamadas: callsTotals[0] || { total: 0, hoy: 0 },
    };
  }
}
