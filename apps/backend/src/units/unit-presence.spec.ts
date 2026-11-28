import { recordUnitActivity, UNIT_ONLINE_SECONDS } from './unit-presence';
import { UnitsService } from './units.service';
import { UnitsController } from './units.controller';

describe('Authenticated unit presence', () => {
  it('records server time only for an active unit user linked to that unit', async () => {
    const database = { query: jest.fn().mockResolvedValue([]) };
    await recordUnitActivity(database, 'own-unit', 'user-id');
    const [sql, values] = database.query.mock.calls[0];
    expect(values).toEqual(['own-unit', 'user-id', false]);
    expect(sql).toContain('clock_timestamp()');
    expect(sql).toContain('usr.id=$2 AND usr.unidad_id=u.id AND usr.activo=true');
    expect(sql).toContain("lower(r.nombre) IN ('unidad','unit')");
  });

  it('updates GPS freshness only on a successful location report', async () => {
    const service = { update: jest.fn().mockRejectedValue(new Error('invalid GPS')), recordActivity: jest.fn() };
    await expect(new UnitsController(service as any).meLocation({ latitud: 91, longitud: 0 }, { user: { sub: 'user-id', unidad_id: 'own-unit' } })).rejects.toThrow('invalid GPS');
    expect(service.recordActivity).not.toHaveBeenCalled();
  });

  it('does not infer online status from catalog updates or saved coordinates', async () => {
    const query = jest.fn().mockResolvedValue([{ id: 'unit-id', clave: 'AMB-001', tipo: 'ambulancia', estado: 'disponible', datos_cad: { en_linea: true }, latitud: 19, longitud: -99, updated_at: new Date() }]);
    const service = new UnitsService({ query } as any, {} as any);
    const [unit] = await service.findAll();
    expect(unit.en_linea).toBe(false);
    expect(unit.gps_reciente).toBe(false);
    expect(unit.ultima_conexion).toBeNull();
    expect(query.mock.calls[0][0]).toContain(`INTERVAL '${UNIT_ONLINE_SECONDS} seconds'`);
    expect(query.mock.calls[0][0]).toContain('live.activo');
  });

  it('GET me records activity for the authenticated unit, not a requested unit', async () => {
    const service = { recordActivity: jest.fn(), findMine: jest.fn().mockResolvedValue({ id: 'own-unit' }) };
    const request = { user: { sub: 'user-id', unidad_id: 'own-unit' }, query: { unidad_id: 'other-unit' } };
    await expect(new UnitsController(service as any).me(request)).resolves.toEqual({ id: 'own-unit' });
    expect(service.recordActivity).toHaveBeenCalledWith('own-unit', 'user-id');
    expect(service.findMine).toHaveBeenCalledWith('own-unit');
  });
});
