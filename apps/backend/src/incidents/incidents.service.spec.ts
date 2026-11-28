import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { IncidentsService } from './incidents.service';

describe('IncidentsService', () => {
  const query = jest.fn();
  const transaction = jest.fn();
  const service = new IncidentsService({ query, transaction } as any);
  beforeEach(() => jest.resetAllMocks());

  it('scopes incident reads to the linked unit', async () => {
    query.mockResolvedValue([]);
    await expect(service.findOne('other-incident', 'own-unit')).rejects.toThrow(NotFoundException);
    expect(query.mock.calls[0][1]).toEqual(['other-incident', 'own-unit']);
    expect(query.mock.calls[0][0]).toContain('scope.unidad_id=$2');
  });
  it('denies unit notes on another unit incident without writing', async () => {
    const write = jest.fn().mockResolvedValueOnce([{ estado: 'en_sitio', datos_cad: {} }]).mockResolvedValueOnce([]);
    transaction.mockImplementation(callback => callback({ query: write }));
    await expect(service.addNote('incident', 'Nota', 'unit-user', 'own-unit')).rejects.toThrow(ForbiddenException);
    expect(write).toHaveBeenCalledTimes(2);
  });
  it.each([
    { estado: 'en_camino', fecha_aceptacion: new Date() },
    { estado: 'en_sitio', fecha_aceptacion: null },
  ])('rejects completion before both acceptance and arrival', async assignment => {
    const write = jest.fn().mockResolvedValueOnce([{ estado: 'en_sitio', datos_cad: {} }]).mockResolvedValueOnce([assignment]);
    transaction.mockImplementation(callback => callback({ query: write }));
    await expect(service.changeStatus('incident', 'RESUELTO', 'unit-user', 'own-unit')).rejects.toThrow(ConflictException);
    expect(write).toHaveBeenCalledTimes(2);
  });
  it('allows completion of an accepted assignment at site', async () => {
    const write = jest.fn(async (sql: string) => {
      if (sql.startsWith('SELECT * FROM incidentes')) return [{ estado: 'en_sitio', datos_cad: {} }];
      if (sql.includes('SELECT d.id,d.fecha_aceptacion')) return [{ estado: 'en_sitio', fecha_aceptacion: new Date() }];
      if (sql.includes('SELECT unidad_id FROM')) return [{ unidad_id: 'own-unit' }];
      return [];
    });
    transaction.mockImplementation(callback => callback({ query: write }));
    query.mockResolvedValue([{ id: 'incident', folio: 1, prioridad: 'baja', estado: 'finalizado', created_at: '2026-11-28T00:00:00Z' }]);
    await expect(service.changeStatus('incident', 'RESUELTO', 'unit-user', 'own-unit')).resolves.toMatchObject({ estado: 'RESUELTO' });
    expect(write.mock.calls.some(([sql]) => sql.startsWith('UPDATE incidentes SET estado'))).toBe(true);
  });
  it('does not let a unit cancel incidents', async () => {
    await expect(service.changeStatus('incident', 'CANCELADO', 'unit-user', 'own-unit')).rejects.toThrow(ForbiddenException);
    expect(transaction).not.toHaveBeenCalled();
  });
  it('returns an empty list without demo incidents', async () => {
    query.mockResolvedValue([]);
    expect(await service.findAll()).toEqual([]);
  });
  it('propagates database errors instead of fabricating records', async () => {
    query.mockRejectedValue(new Error('offline'));
    await expect(service.findAll()).rejects.toThrow('offline');
  });
  it('normalizes legacy database records and preserves zero coordinates', async () => {
    query.mockResolvedValue([
      {
        id: 'id',
        folio: 1234567,
        created_at: '2027-01-01T00:00:00Z',
        categoria_codigo: 'MED-01',
        prioridad: 'alta',
        estado: 'recibido',
        latitud: 0,
        longitud: 0,
        datos_cad: { numero_telefono: '555' },
      },
    ]);
    expect((await service.findAll())[0]).toMatchObject({
      folio: 'EMG-2027-1234567',
      estado: 'CREADO',
      tipo_incidente: 'EMERGENCIA_MEDICA',
      latitud: 0,
      numero_telefono: '555',
    });
  });
  it('rejects invalid coordinates before writing', async () => {
    await expect(
      service.create(
        {
          tipo_incidente: 'ROBO',
          prioridad: 'ALTA',
          numero_telefono: '555',
          descripcion: 'Reporte',
          latitud: 91,
          longitud: 0,
        },
        'operador',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(transaction).not.toHaveBeenCalled();
  });
  it('reports missing incidents', async () => {
    query.mockResolvedValue([]);
    await expect(service.findOne('id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
  it('commits parameterized data and returns the persisted incident', async () => {
    const write = jest
      .fn()
      .mockResolvedValueOnce([{ id: 'category' }])
      .mockResolvedValueOnce([{ id: 'incident' }]);
    transaction.mockImplementation((callback) => callback({ query: write }));
    query.mockResolvedValue([
      {
        id: 'incident',
        folio: 1,
        created_at: '2026-10-31T00:00:00Z',
        categoria_codigo: 'ROBO',
        prioridad: 'alta',
        estado: 'recibido',
      },
    ]);
    const result = await service.create(
      {
        tipo_incidente: 'ROBO',
        prioridad: 'ALTA',
        numero_telefono: '555',
        descripcion: "Reporte ' ejemplo",
        latitud: 0,
        longitud: 0,
      },
      'operador',
    );
    expect(result.folio).toBe('EMG-2026-000001');
    expect(write.mock.calls[1][1][2]).toBe("Reporte ' ejemplo");
    expect(write.mock.calls[1][1][5]).toBe(0);
  });
});
