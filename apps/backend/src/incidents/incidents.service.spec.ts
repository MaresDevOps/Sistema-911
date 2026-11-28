import { BadRequestException, NotFoundException } from '@nestjs/common';
import { IncidentsService } from './incidents.service';

describe('IncidentsService', () => {
  const query = jest.fn();
  const transaction = jest.fn();
  const service = new IncidentsService({ query, transaction } as any);
  beforeEach(() => jest.resetAllMocks());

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
