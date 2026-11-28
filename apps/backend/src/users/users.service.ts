import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { AuditService } from '../audit/audit.service';
import { normalizeRole } from '../auth/roles.guard';
const roleNames = {
  ADMIN: 'admin',
  SUPERVISOR: 'supervisor',
  OPERATOR: 'operador',
  UNIT: 'unidad',
};
@Injectable()
export class UsersService {
  constructor(
    private readonly db: DataSource,
    private readonly audit?: AuditService,
  ) {}
  async findAll() {
    const rows = await this.db
      .query(`SELECT u.id,u.username,u.nombre_completo,u.email,u.activo,u.ultimo_acceso,r.nombre AS rol,
      un.clave AS unidad_codigo
      FROM usuarios u JOIN roles r ON r.id=u.rol_id
      LEFT JOIN unidades un ON un.id=u.unidad_id ORDER BY u.nombre_completo`);
    return rows.map((u) => ({
      id: u.id,
      username: u.username,
      nombre: u.nombre_completo,
      email: u.email || '',
      rol: normalizeRole(u.rol),
      estado: u.activo ? 'ACTIVO' : 'INACTIVO',
      unidad_codigo: u.unidad_codigo || null,
      ultimo_acceso: u.ultimo_acceso,
    }));
  }
  roles() {
    return [
      {
        id: 'ADMIN',
        nombre: 'Administrador',
        descripcion: 'Administra usuarios, roles, unidades y operación',
      },
      {
        id: 'SUPERVISOR',
        nombre: 'Supervisor',
        descripcion: 'Administra unidades y coordina la operación',
      },
      {
        id: 'OPERATOR',
        nombre: 'Operador',
        descripcion: 'Atiende llamadas, incidentes y despacho',
      },
      {
        id: 'UNIT',
        nombre: 'Unidad',
        descripcion: 'Unidad en campo - acceso desde la app movil',
      },
    ];
  }
  async save(id: string | null, input: any, actor: string) {
    if (!input || typeof input !== 'object' || Array.isArray(input))
      throw new BadRequestException('Datos inválidos');
    if (
      typeof input.nombre !== 'string' ||
      !input.nombre.trim() ||
      input.nombre.length > 150 ||
      typeof input.username !== 'string' ||
      !/^[a-zA-Z0-9_.-]{3,50}$/.test(input.username) ||
      !Object.prototype.hasOwnProperty.call(roleNames, input.rol) ||
      !['ACTIVO', 'INACTIVO'].includes(input.estado)
    )
      throw new BadRequestException('Nombre, usuario, rol o estado inválido');
    if (
      typeof input.email !== 'string' ||
      input.email.length > 254 ||
      (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email))
    )
      throw new BadRequestException('Correo inválido');
    if (
      (!id || input.password) &&
      (typeof input.password !== 'string' ||
        input.password.length < 8 ||
        Buffer.byteLength(input.password) > 72)
    )
      throw new BadRequestException(
        'La contraseña debe tener al menos 8 caracteres y como máximo 72 bytes',
      );
    const hash = input.password ? await bcrypt.hash(input.password, 12) : null;
    try {
      const savedId = await this.db.transaction(async (manager) => {
        await manager.query('SELECT pg_advisory_xact_lock(9112026)');
        if (id) {
          const [old] = await manager.query(
            `SELECT u.*,r.nombre AS rol FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE u.id=$1 FOR UPDATE OF u`,
            [id],
          );
          if (!old) throw new NotFoundException('Usuario no encontrado');
          if (id === actor && input.estado === 'INACTIVO')
            throw new ConflictException(
              'No puedes desactivar tu propia cuenta',
            );
          if (
            old.activo &&
            normalizeRole(old.rol) === 'ADMIN' &&
            (input.rol !== 'ADMIN' || input.estado !== 'ACTIVO')
          ) {
            const [count] = await manager.query(
              `SELECT COUNT(*)::int AS total FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE u.activo AND lower(r.nombre)='admin'`,
            );
            if (count.total <= 1)
              throw new ConflictException(
                'Debe permanecer al menos un administrador activo',
              );
          }
        }
        const [role] = await manager.query(
          'SELECT id FROM roles WHERE nombre=$1',
          [roleNames[input.rol]],
        );
        if (!role) throw new BadRequestException('Rol no configurado');
        let unidadId: string | null = null;
        if (input.rol === 'UNIT') {
          if (typeof input.unidad_codigo !== 'string' || !input.unidad_codigo.trim() || input.unidad_codigo.length > 50)
            throw new BadRequestException('El rol Unidad requiere una unidad asignada válida');
          const [unit] = await manager.query(
            'SELECT id FROM unidades WHERE clave=$1 AND eliminado_at IS NULL FOR UPDATE',
            [input.unidad_codigo.trim()],
          );
          if (!unit) throw new BadRequestException('Unidad no encontrada');
          unidadId = unit.id;
        } else if (input.unidad_codigo) {
          throw new BadRequestException('Solo el rol Unidad puede vincularse a una unidad');
        }
        const args = [
          input.username,
          input.nombre.trim(),
          input.email || null,
          role.id,
          input.estado === 'ACTIVO',
          hash,
          unidadId,
        ];
        if (id) {
          await manager.query(
            `UPDATE usuarios SET username=$1,nombre_completo=$2,email=$3,rol_id=$4,activo=$5,
            password_hash=COALESCE($6,password_hash),unidad_id=$7,updated_at=NOW() WHERE id=$8`,
            [...args, id],
          );
          return id;
        }
        const [created] = await manager.query(
          `INSERT INTO usuarios(username,nombre_completo,email,rol_id,activo,password_hash,unidad_id)
          VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
          args,
        );
        return created.id;
      });
      void this.audit?.record(
        'USUARIO',
        savedId,
        id ? 'ACTUALIZAR_USUARIO' : 'CREAR_USUARIO',
        { id: actor },
        `${id ? 'Actualizado' : 'Creado'} el usuario @${input.username} con rol ${input.rol}`,
        { username: input.username, rol: input.rol, estado: input.estado },
      );
      return (await this.findAll()).find((user) => user.id === savedId);
    } catch (error) {
      if (error.code === '23505')
        throw new ConflictException('Ese nombre de usuario ya existe');
      throw error;
    }
  }
  async disable(id: string, actor: string) {
    const username = await this.db.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(9112026)');
      const [user] = await manager.query(
        `SELECT u.*,r.nombre AS rol FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE u.id=$1 FOR UPDATE OF u`,
        [id],
      );
      if (!user) throw new NotFoundException('Usuario no encontrado');
      if (id === actor)
        throw new ConflictException('No puedes desactivar tu propia cuenta');
      if (user.activo && normalizeRole(user.rol) === 'ADMIN') {
        const [count] = await manager.query(
          `SELECT COUNT(*)::int AS total FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE u.activo AND lower(r.nombre)='admin'`,
        );
        if (count.total <= 1)
          throw new ConflictException(
            'Debe permanecer al menos un administrador activo',
          );
      }
      await manager.query(
        'UPDATE usuarios SET activo=false,updated_at=NOW() WHERE id=$1',
        [id],
      );
      return user.username as string;
    });
    void this.audit?.record(
      'USUARIO',
      id,
      'DESACTIVAR_USUARIO',
      { id: actor },
      `Usuario @${username} desactivado`,
      { username },
    );
    return (await this.findAll()).find((user) => user.id === id);
  }
}
