import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';
import { UnitsController } from '../units/units.controller';
import { IncidentsController } from '../incidents/incidents.controller';
import { UsersController } from '../users/users.controller';
import { ReportsController } from '../reports/reports.controller';
import { AuditController } from '../audit/audit.controller';
import { AuthController } from './auth.controller';

const request = { headers: { authorization: 'Bearer valid' }, user: undefined };
const context = (controller: any, method: string) => ({
  getClass: () => controller,
  getHandler: () => controller.prototype[method],
  switchToHttp: () => ({ getRequest: () => request }),
}) as any;
const guard = (rol: string, active = true) => new JwtAuthGuard(
  { verifyAsync: jest.fn().mockResolvedValue({ sub: 'user-id' }) } as any,
  { query: jest.fn().mockResolvedValue(active ? [{ id: 'user-id', username: 'test', rol, unidad_id: 'own-unit' }] : []) } as any,
);

describe('Endpoint authorization', () => {
  it.each(['create', 'status'])('allows an operator to use incident %s', async method => {
    await expect(guard('operador').canActivate(context(IncidentsController, method))).resolves.toBe(true);
  });
  it.each(['assign', 'release', 'status', 'findAll'])('allows an operator to use units %s', async method => {
    await expect(guard('operador').canActivate(context(UnitsController, method))).resolves.toBe(true);
  });
  it.each(['findAll', 'dispatchable', 'assign', 'release', 'status', 'update', 'create', 'remove'])('blocks unit access to global units %s', async method => {
    await expect(guard('unidad').canActivate(context(UnitsController, method))).rejects.toThrow(ForbiddenException);
  });
  it.each(['me', 'meStatus', 'meLocation', 'meRespond'])('allows a unit to use %s', async method => {
    await expect(guard('unidad').canActivate(context(UnitsController, method))).resolves.toBe(true);
  });
  it.each([['operador', UsersController, 'list'], ['supervisor', UsersController, 'list'], ['operador', ReportsController, 'summary'], ['operador', AuditController, 'findAll'], ['unidad', IncidentsController, 'findAll']])('denies %s restricted controller access', async (role, controller, method) => {
    await expect(guard(role as string).canActivate(context(controller, method as string))).rejects.toThrow(ForbiddenException);
  });
  it('allows a unit to validate its own session', async () => {
    await expect(guard('unidad').canActivate(context(AuthController, 'me'))).resolves.toBe(true);
  });
  it('rejects a disabled user even with a valid token', async () => {
    await expect(guard('admin', false).canActivate(context(UnitsController, 'findAll'))).rejects.toThrow(UnauthorizedException);
  });
  it('uses the linked unit rather than a client-selected id', async () => {
    const service = { update: jest.fn(), recordActivity: jest.fn(), findMine: jest.fn().mockResolvedValue({ id: 'own-unit' }) };
    const controller = new UnitsController(service as any);
    await expect(controller.meLocation({ latitud: 19, longitud: -99, id: 'other-unit' } as any, { user: { unidad_id: 'own-unit', sub: 'user-id', username: 'test' } })).resolves.toEqual({ id: 'own-unit' });
    expect(service.update.mock.calls[0][0]).toBe('own-unit');
    expect(service.recordActivity).toHaveBeenCalledWith('own-unit', 'user-id', true);
  });
  it('does not silently reject a dispatch on malformed accept input', () => {
    const service = { respondAssignment: jest.fn() };
    const controller = new UnitsController(service as any);
    expect(() => controller.meRespond(undefined, { user: { unidad_id: 'own-unit' } })).toThrow(BadRequestException);
    expect(service.respondAssignment).not.toHaveBeenCalled();
  });
});
