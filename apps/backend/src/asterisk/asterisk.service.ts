import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as ari from 'ari-client';
import { AuditService } from '../audit/audit.service';
import { EventsGateway } from '../events/events.gateway';
import { Call } from '../entities/call.entity';
import {
  AriChannel,
  AriStasisStartEvent,
  AriStasisEndEvent,
  AsteriskSystemStatus,
} from './asterisk.types';

@Injectable()
export class AsteriskService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AsteriskService.name);
  private client: any = null;
  private isConnected = false;
  private isConnecting = false;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private retryDelayMs = 5000;

  private ariUrl = 'http://100.123.14.31:8088';
  private ariUsername = 'backend911';
  private appName = 'emergency911';
  private hostDisplay = '100.123.14.31:8088';

  // Canales activos actualmente en la aplicación Stasis
  private readonly activeChannels = new Map<string, AriChannel>();

  constructor(
    private readonly configService: ConfigService,
    private readonly eventsGateway: EventsGateway,
    @InjectRepository(Call)
    private readonly callRepository: Repository<Call>,
    private readonly audit?: AuditService,
  ) {}

  async onModuleInit() {
    this.loadConfiguration();
    void this.connectAri();
  }

  onModuleDestroy() {
    this.cleanupClient();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private loadConfiguration() {
    const rawUrl = this.configService.get<string>(
      'ASTERISK_ARI_URL',
      'http://100.123.14.31:8088',
    );
    // Normalizar URL eliminando sufijo /ari si estuviese presente para compatibilidad con ari-client
    this.ariUrl = rawUrl.replace(/\/ari\/?$/, '');
    this.ariUsername = this.configService.get<string>(
      'ASTERISK_ARI_USERNAME',
      'backend911',
    );
    this.appName = this.configService.get<string>(
      'ASTERISK_ARI_APP',
      'emergency911',
    );

    try {
      const parsed = new URL(this.ariUrl);
      this.hostDisplay = parsed.host;
    } catch {
      this.hostDisplay = this.ariUrl;
    }
  }

  private async connectAri() {
    if (this.isConnecting) return;
    this.isConnecting = true;

    // Obtener contraseña exclusivamente desde variables de entorno
    const password = this.configService.get<string>(
      'ASTERISK_ARI_PASSWORD',
      '',
    );

    if (!password) {
      this.logger.warn(
        `ASTERISK_ARI_PASSWORD no configurada en entorno. Conexión postergada.`,
      );
      this.isConnecting = false;
      this.scheduleReconnect(10000);
      return;
    }

    this.logger.log(
      `Iniciando conexión a Asterisk ARI en ${this.hostDisplay} (Usuario: ${this.ariUsername}, App: ${this.appName})`,
    );

    try {
      // Limpiar cliente y listeners previos para evitar duplicación de eventos
      this.cleanupClient();

      const client = await Promise.race([
        ari.connect(this.ariUrl, this.ariUsername, password),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error('Timeout de conexión ARI (15s)')),
            15000,
          ),
        ),
      ]);
      this.client = client;

      // Registrar los escuchadores de eventos UNA SOLA VEZ sobre la nueva instancia
      this.setupListeners(client);

      // Iniciar escucha WebSocket en la aplicación Stasis requerida
      client.start(this.appName);

      this.isConnecting = false;
      this.retryDelayMs = 5000;
    } catch (error: any) {
      this.isConnected = false;
      this.isConnecting = false;
      this.logger.error(
        `Error conectando a Asterisk ARI en ${this.hostDisplay}: ${error?.message || error}`,
      );

      this.eventsGateway.server?.to('staff').emit('asterisk:disconnected', {
        host: this.hostDisplay,
        error: error?.message || 'Error de conexión',
      });

      this.scheduleReconnect();
    }
  }

  private setupListeners(client: any) {
    // 1. Evento StasisStart (Canal entra a la aplicación emergency911)
    client.on(
      'StasisStart',
      (event: AriStasisStartEvent, channel: AriChannel) => {
        this.handleStasisStart(event, channel);
      },
    );

    // 2. Evento StasisEnd (Canal sale de la aplicación)
    client.on('StasisEnd', (event: AriStasisEndEvent, channel: AriChannel) => {
      this.handleStasisEnd(event, channel);
    });

    // 3. Evento ChannelStateChange (Ringing, Up, etc.)
    client.on('ChannelStateChange', (event: any, channel: AriChannel) => {
      this.handleChannelStateChange(event, channel);
    });

    // 4. Evento ChannelDestroyed
    client.on('ChannelDestroyed', (event: any, channel: AriChannel) => {
      this.handleChannelDestroyed(event, channel);
    });

    // 5. Manejo del ciclo de vida del WebSocket subyacente
    client.on('WebSocketConnected', () => {
      this.isConnected = true;
      this.logger.log(
        `WebSocket ARI activo y escuchando eventos de '${this.appName}'`,
      );
      this.eventsGateway.server?.to('staff').emit('asterisk:connected', {
        host: this.hostDisplay,
        app: this.appName,
      });
    });

    client.on('WebSocketReconnecting', (err: any) => {
      this.isConnected = false;
      this.logger.warn(
        `WebSocket ARI reconectando automáticamente... ${err?.message || ''}`,
      );
      this.eventsGateway.server?.to('staff').emit('asterisk:disconnected', {
        host: this.hostDisplay,
        status: 'reconnecting',
      });
    });

    client.on('WebSocketMaxRetries', (err: any) => {
      this.isConnected = false;
      this.logger.error(
        `WebSocket ARI superó el máximo de reintentos: ${err?.message || ''}`,
      );
      this.scheduleReconnect();
    });
  }

  private cleanupClient() {
    if (this.client) {
      try {
        this.client.removeAllListeners();
        if (typeof this.client.stop === 'function') {
          this.client.stop();
        }
      } catch (err: any) {
        this.logger.debug(
          `Limpieza de cliente ARI previo: ${err?.message || err}`,
        );
      }
      this.client = null;
    }
  }

  private scheduleReconnect(delayMs?: number) {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    const delay = delayMs || this.retryDelayMs;
    this.logger.log(
      `Programando reintento de conexión a Asterisk ARI en ${Math.round(delay / 1000)}s...`,
    );
    this.reconnectTimer = setTimeout(() => {
      this.connectAri();
    }, delay);

    // Incrementar backoff exponencial hasta máximo 30s
    this.retryDelayMs = Math.min(this.retryDelayMs * 1.5, 30000);
  }

  // ==========================================
  // MANEJADORES DE EVENTOS ARI
  // ==========================================

  private async handleStasisStart(
    event: AriStasisStartEvent,
    channel: AriChannel,
  ) {
    const channelId = channel.id;
    const callerNumber = channel.caller?.number || 'Desconocido';
    const callerName = channel.caller?.name || 'Llamada Entrante';
    const destination = channel.dialplan?.exten || '9110';
    const timestamp = event.timestamp || new Date().toISOString();

    this.logger.log(
      `[StasisStart] Canal ${channel.name} (${channelId}) de ${callerNumber} -> exten ${destination}`,
    );

    // Registrar en memoria de canales activos
    this.activeChannels.set(channelId, channel);

    // 1. Notificar inmediatamente al frontend vía WebSocket existente
    this.eventsGateway.server?.to('staff').emit('call:incoming', {
      channelId,
      callerNumber,
      callerName,
      destination,
      state: channel.state,
      timestamp,
    });

    // 2. Persistir llamada en PostgreSQL (tabla 'llamadas')
    try {
      const nuevaLlamada = this.callRepository.create({
        callId: channelId,
        callerId: callerNumber,
        channel: channel.name,
        provider: 'PJSIP',
        estado: 'incoming',
        fechaHoraEntrada: new Date(),
      });
      const saved = await this.callRepository.save(nuevaLlamada);
      this.eventsGateway.server?.to('staff').emit('calls:changed', { accion: 'entrante' });
      void this.audit?.record(
        'LLAMADA',
        saved.id,
        'LLAMADA_ENTRANTE',
        {},
        `Llamada ARI de ${callerNumber} hacia extensión ${destination}`,
      );
    } catch (err: any) {
      this.logger.warn(
        `No se pudo persistir llamada ${channelId} en base de datos: ${err?.message || err}`,
      );
    }
  }

  private async handleStasisEnd(event: AriStasisEndEvent, channel: AriChannel) {
    const channelId = channel.id;
    this.logger.log(
      `[StasisEnd] Canal ${channel.name} (${channelId}) finalizado`,
    );

    this.activeChannels.delete(channelId);

    // Notificar al frontend
    this.eventsGateway.server?.to('staff').emit('call:ended', {
      channelId,
      timestamp: event.timestamp || new Date().toISOString(),
    });

    // Actualizar estado en PostgreSQL
    try {
      await this.callRepository.update(
        { callId: channelId },
        { estado: 'ended', fechaHoraFin: new Date() },
      );
      this.eventsGateway.server?.to('staff').emit('calls:changed', { accion: 'ended' });
    } catch (err: any) {
      this.logger.warn(
        `No se pudo actualizar llamada finalizada en BD: ${err?.message || err}`,
      );
    }
  }

  private async handleChannelStateChange(event: any, channel: AriChannel) {
    const channelId = channel.id;
    this.logger.log(
      `[ChannelStateChange] Canal ${channel.name} cambió a estado: ${channel.state}`,
    );

    if (this.activeChannels.has(channelId)) {
      this.activeChannels.set(channelId, channel);
    }

    if (channel.state === 'Up') {
      this.eventsGateway.server?.to('staff').emit('call:answered', {
        channelId,
        state: channel.state,
        timestamp: new Date().toISOString(),
      });

      try {
        await this.callRepository.update(
          { callId: channelId },
          { estado: 'answered', fechaHoraContestada: new Date() },
        );
        this.eventsGateway.server?.to('staff').emit('calls:changed', {
          accion: 'answered',
        });
      } catch (err: any) {
        this.logger.warn(
          `No se pudo actualizar estado 'answered' en BD: ${err?.message || err}`,
        );
      }
    } else {
      this.eventsGateway.server?.to('staff').emit('call:state_change', {
        channelId,
        state: channel.state,
      });
    }
  }

  private handleChannelDestroyed(event: any, channel: AriChannel) {
    this.activeChannels.delete(channel.id);
    this.eventsGateway.server?.to('staff').emit('call:destroyed', {
      channelId: channel.id,
    });
  }

  // ==========================================
  // OPERACIONES DE CANAL (CONTESTAR / COLGAR)
  // ==========================================

  async answerChannel(
    channelId: string,
    operatorUsername?: string,
  ): Promise<{ success: boolean; channelId: string }> {
    if (!this.isConnected || !this.client) {
      throw new ServiceUnavailableException(
        'El servidor Asterisk ARI no se encuentra conectado',
      );
    }

    this.logger.log(
      `Operador '${operatorUsername || 'sistema'}' solicitó contestar canal ${channelId}`,
    );

    return new Promise((resolve, reject) => {
      this.client.channels.answer({ channelId }, (err: any) => {
        if (err) {
          this.logger.error(
            `Error contestando canal ${channelId}: ${err?.message || err}`,
          );
          return reject(
            new NotFoundException(
              `Canal ${channelId} no disponible para contestar o ya finalizado`,
            ),
          );
        }

        this.logger.log(`Canal ${channelId} contestado exitosamente vía ARI`);
        resolve({ success: true, channelId });
      });
    });
  }

  async hangupChannel(
    channelId: string,
    reason = 'normal',
    operatorUsername?: string,
  ): Promise<{ success: boolean; channelId: string }> {
    if (!this.isConnected || !this.client) {
      throw new ServiceUnavailableException(
        'El servidor Asterisk ARI no se encuentra conectado',
      );
    }

    this.logger.log(
      `Operador '${operatorUsername || 'sistema'}' solicitó colgar canal ${channelId}`,
    );

    return new Promise((resolve) => {
      this.client.channels.hangup({ channelId, reason }, (err: any) => {
        if (err) {
          this.logger.warn(
            `Canal ${channelId} no pudo ser colgado (posiblemente ya finalizado): ${err?.message || err}`,
          );
          this.activeChannels.delete(channelId);
          return resolve({ success: true, channelId });
        }

        this.activeChannels.delete(channelId);
        this.logger.log(`Canal ${channelId} colgado exitosamente vía ARI`);
        resolve({ success: true, channelId });
      });
    });
  }

  getActiveChannels(): AriChannel[] {
    return Array.from(this.activeChannels.values());
  }

  getStatus(): AsteriskSystemStatus {
    return {
      connected: this.isConnected,
      host: this.hostDisplay,
      ari: this.isConnected,
      app: this.appName,
      activeChannelsCount: this.activeChannels.size,
    };
  }

  getClient(): any {
    return this.client;
  }
}
