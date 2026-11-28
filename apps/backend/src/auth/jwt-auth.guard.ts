import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { Reflector } from '@nestjs/core';
import { normalizeRole, RolesGuard } from './roles.guard';
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly database: DataSource,
    private readonly reflector: Reflector = new Reflector(),
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization;
    if (typeof header !== 'string' || !header.startsWith('Bearer '))
      throw new UnauthorizedException('Token de autenticación requerido');
    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(header.slice(7));
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
    // Load current permissions so disabling an account or changing its role applies immediately.
    const [user] = await this.database.query(
      `SELECT u.id,u.username,u.unidad_id,r.nombre AS rol FROM usuarios u
      JOIN roles r ON r.id=u.rol_id WHERE u.id::text=$1 AND u.activo=true`,
      [String(payload.sub)],
    );
    if (!user)
      throw new UnauthorizedException(
        'La sesión ya no es válida. Inicia sesión nuevamente',
      );
    request.user = {
      sub: user.id,
      username: user.username,
      role: normalizeRole(user.rol),
      unidad_id: user.unidad_id || null,
    };
    return new RolesGuard(this.reflector).canActivate(context);
  }
}
