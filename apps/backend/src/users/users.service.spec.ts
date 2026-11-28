import { BadRequestException } from '@nestjs/common';
import { UsersService } from './users.service';

describe('User and unit validation', () => {
  const input = { username: 'unituser', nombre: 'Unidad', email: '', estado: 'ACTIVO', password: '', rol: 'UNIT', unidad_codigo: 'AMB-001' };
  let query: jest.Mock;
  let service: UsersService;

  beforeEach(() => {
    query = jest.fn(async (sql: string) => {
      if (sql.includes('SELECT u.*')) return [{ id: 'existing-id', rol: 'operador', activo: true }];
      if (sql.includes('SELECT id FROM roles')) return [{ id: 'role-id' }];
      return [];
    });
    service = new UsersService({ transaction: (fn: any) => fn({ query }), query } as any);
  });

  it('does not update a user if its selected unit does not exist', async () => {
    await expect(service.save('existing-id', input, 'admin-id')).rejects.toThrow(BadRequestException);
    expect(query.mock.calls.some(([sql]) => sql.startsWith('UPDATE usuarios'))).toBe(false);
  });

  it('requires a unit for the unit role', async () => {
    await expect(service.save('existing-id', { ...input, unidad_codigo: '' }, 'admin-id')).rejects.toThrow(BadRequestException);
    expect(query.mock.calls.some(([sql]) => sql.startsWith('UPDATE usuarios'))).toBe(false);
  });

  it('rejects unit linkage for console roles', async () => {
    await expect(service.save('existing-id', { ...input, rol: 'OPERATOR' }, 'admin-id')).rejects.toThrow(BadRequestException);
  });

  it('clears the unit association when converting to a console role', async () => {
    jest.spyOn(service, 'findAll').mockResolvedValue([]);
    await service.save('existing-id', { ...input, rol: 'OPERATOR', unidad_codigo: '' }, 'admin-id');
    const update = query.mock.calls.find(([sql]) => sql.startsWith('UPDATE usuarios'));
    expect(update?.[1]?.[6]).toBeNull();
  });
});
