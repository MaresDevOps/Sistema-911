import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { AuditService } from '../audit/audit.service';
import { normalizeRole } from './roles.guard';
@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private dataSource: DataSource,
    private audit?: AuditService,
  ) {}
  async validateUser(username: string, pass: string) {
    const [user] = await this.dataSource.query(
      `SELECT u.id,u.username,u.password_hash,u.unidad_id,r.nombre AS rol,un.clave AS unidad_codigo
      FROM usuarios u JOIN roles r ON r.id=u.rol_id
      LEFT JOIN unidades un ON un.id=u.unidad_id AND un.eliminado_at IS NULL
      WHERE u.username=$1 AND u.activo=true`,
      [username],
    );
    if (!user || !(await bcrypt.compare(pass, user.password_hash))) return null;
    return {
      id: user.id,
      username: user.username,
      role: normalizeRole(user.rol),
      unidad_id: user.unidad_id || null,
      unidad_codigo: user.unidad_codigo || null,
    };
  }
  async login(credentials: { username: string; password: string }) {
    if (
      !credentials ||
      typeof credentials.username !== 'string' ||
      typeof credentials.password !== 'string' ||
      credentials.password.length > 72
    )
      throw new BadRequestException('Usuario o contraseña inválidos');
    const user = await this.validateUser(
      credentials.username,
      credentials.password,
    );
    if (!user) {
      const [known] = await this.dataSource.query(
        'SELECT id FROM usuarios WHERE username=$1',
        [credentials.username],
      );
      if (known)
        void this.audit?.record(
          'USUARIO',
          known.id,
          'ACCESO_FALLIDO',
          { id: known.id },
          `Intento de acceso rechazado para @${credentials.username}`,
        );
      throw new UnauthorizedException('Usuario o contraseña incorrectos');
    }
    await this.dataSource.query(
      'UPDATE usuarios SET ultimo_acceso=NOW() WHERE id=$1',
      [user.id],
    );
    void this.audit?.record(
      'USUARIO',
      user.id,
      'INICIO_SESION',
      { id: user.id },
      `Acceso autorizado para @${user.username}`,
    );
    return {
      token: this.jwtService.sign({
        username: user.username,
        sub: user.id,
        role: user.role,
      }),
      user,
    };
  }
}
