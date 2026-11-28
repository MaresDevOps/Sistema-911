import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { normalizeRole, RolesGuard } from './roles.guard';

const context = (role: string) => ({
  getHandler: () => () => undefined,
  getClass: () => class {},
  switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }),
}) as any;

describe('Role authorization', () => {
  it.each(['ADMIN', 'SUPERVISOR', 'OPERATOR'])('allows console role %s by default', role => {
    expect(new RolesGuard(new Reflector()).canActivate(context(role))).toBe(true);
  });

  it.each(['UNIT', 'UNKNOWN', undefined])('denies non-console role %s by default', role => {
    expect(() => new RolesGuard(new Reflector()).canActivate(context(role))).toThrow(ForbiddenException);
  });

  it('honors explicit role restrictions', () => {
    const reflector = { getAllAndOverride: () => ['ADMIN'] } as any;
    expect(() => new RolesGuard(reflector).canActivate(context('OPERATOR'))).toThrow(ForbiddenException);
  });

  it('accepts an explicitly permitted unit', () => {
    const reflector = { getAllAndOverride: () => ['UNIT'] } as any;
    expect(new RolesGuard(reflector).canActivate(context('UNIT'))).toBe(true);
  });

  it('does not turn an unknown role into an operator', () => {
    expect(normalizeRole('unexpected')).toBe('UNKNOWN');
    expect(normalizeRole('unit')).toBe('UNIT');
  });
});
