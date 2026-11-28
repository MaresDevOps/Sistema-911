import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { normalizeRole } from '../auth/roles.guard';
import { recordUnitActivity } from '../units/unit-presence';

@WebSocketGateway({
  cors: {
    origin: (origin, callback) => {
      const allowed = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map(value => value.trim());
      callback(null, !origin || allowed.includes(origin));
    },
  },
})
export class EventsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger: Logger = new Logger('EventsGateway');

  constructor(private readonly jwt: JwtService, private readonly database: DataSource) {}

  private async currentUser(token: string) {
    const payload = await this.jwt.verifyAsync(token);
    if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number')
      throw new Error('Invalid session');
    const [user] = await this.database.query(
      `SELECT u.id,u.unidad_id,r.nombre AS rol FROM usuarios u
       JOIN roles r ON r.id=u.rol_id WHERE u.id::text=$1 AND u.activo=true`,
      [payload.sub],
    );
    const role = normalizeRole(user?.rol);
    if (!user || !['ADMIN', 'SUPERVISOR', 'OPERATOR', 'UNIT'].includes(role) || (role === 'UNIT' && !user.unidad_id))
      throw new Error('Invalid session');
    return { id: user.id, role, unidad_id: user.unidad_id, exp: payload.exp };
  }

  afterInit(server: Server) {
    server.use(async (client, next) => {
      try {
        const token = client.handshake.auth?.token;
        if (typeof token !== 'string' || token.length > 8192) throw new Error('Invalid token');
        client.data.user = await this.currentUser(token);
        const user = client.data.user;
        if (user.role === 'UNIT') await recordUnitActivity(this.database, user.unidad_id, user.id);
        next();
      } catch {
        next(new Error('Sesión no válida'));
      }
    });
  }

  handleConnection(client: Socket) {
    const user = client.data.user;
    if (!user) { client.disconnect(true); return; }
    void client.join(user.role === 'UNIT' ? `unit:${user.unidad_id}` : 'staff');
    if (['ADMIN', 'SUPERVISOR'].includes(user.role)) void client.join('supervisors');
    const expiry = setTimeout(() => client.disconnect(true), Math.max(0, user.exp * 1000 - Date.now()));
    let checking = false;
    const refresh = setInterval(async () => {
      if (checking) return;
      checking = true;
      try {
        const current = await this.currentUser(client.handshake.auth.token);
        if (current.role !== user.role || current.unidad_id !== user.unidad_id) { client.disconnect(true); return; }
        if (current.role === 'UNIT') await recordUnitActivity(this.database, current.unidad_id, current.id);
      } catch {
        client.disconnect(true);
      } finally { checking = false; }
    }, 15000);
    client.once('disconnect', () => { clearTimeout(expiry); clearInterval(refresh); });
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('authenticate')
  handleAuthenticate(client: Socket) {
    if (!client.data.user) { client.disconnect(true); return; }
    client.emit('authenticated', { status: 'ok' });
  }
}
