import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
export const Roles = (...roles: string[]) => SetMetadata('cad_roles', roles);
export const normalizeRole = (role: string) =>
  ({
    admin: 'ADMIN',
    supervisor: 'SUPERVISOR',
    operador: 'OPERATOR',
    operator: 'OPERATOR',
    unidad: 'UNIT',
    unit: 'UNIT',
  })[role?.toLowerCase()] || 'UNKNOWN';
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext) {
    const allowed = this.reflector.getAllAndOverride<string[]>('cad_roles', [
      context.getHandler(),
      context.getClass(),
    ]) ?? ['ADMIN', 'SUPERVISOR', 'OPERATOR'];
    if (!allowed.includes(context.switchToHttp().getRequest().user?.role))
      throw new ForbiddenException('Tu rol no permite esta operación');
    return true;
  }
}
