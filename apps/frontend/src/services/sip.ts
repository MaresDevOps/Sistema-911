import { UserAgent, Registerer, RegistererState, Invitation, Inviter, Session, SessionState, Web } from 'sip.js';

export type PhoneEvent =
  | { type: 'status'; registered: boolean; message: string }
  | { type: 'incoming'; id: string; number: string; extension: string }
  | { type: 'answered'; id: string }
  | { type: 'ended'; id: string };

export interface SIPConfig {
  domain: string;
  extension: string;
  password: string;
  wsServer: string;
}

const STORAGE_KEY = 'sistema911_sip';

class SIPService {
  private agent?: UserAgent;
  private registerer?: Registerer;
  private session?: Session;
  private listeners = new Set<(event: PhoneEvent) => void>();
  private audio?: HTMLAudioElement;
  private domain = '';
  private extension = '';
  private registered = false;
  private connecting = false;
  private answering = false;
  private lastMessage = 'Telefonía desconectada';
  private params?: SIPConfig;
  private manualStop = false;
  private reconnectTimer?: ReturnType<typeof setTimeout>;

  savedConfig(): SIPConfig | undefined {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return undefined;
      const cfg = JSON.parse(raw) as SIPConfig;
      return cfg.domain && cfg.extension && cfg.password && cfg.wsServer ? cfg : undefined;
    } catch { return undefined; }
  }

  isActive() { return this.registered || this.connecting || !!this.agent; }

  subscribe(listener: (event: PhoneEvent) => void) {
    this.listeners.add(listener);
    listener({ type: 'status', registered: this.registered, message: this.lastMessage });
    return () => { this.listeners.delete(listener); };
  }
  private emit(event: PhoneEvent) { this.listeners.forEach(listener => listener(event)); }
  private status(registered: boolean, message: string) {
    this.registered = registered;
    this.lastMessage = message;
    this.emit({ type: 'status', registered, message });
  }
  hasSession(id: string) { return this.session?.id === id; }

  async connect(domain: string, extension: string, password: string, wsServer: string, audio: HTMLAudioElement) {
    if (this.connecting) throw new Error('Conexión SIP en curso');
    if (this.session) throw new Error('Finaliza la llamada antes de cambiar la conexión');
    const uri = UserAgent.makeURI(`sip:${extension}@${domain}`);
    if (!uri || !password || !/^wss?:\/\//.test(wsServer)) throw new Error('Revisa dominio, extensión, contraseña y URL WSS');
    this.connecting = true;
    this.manualStop = false;
    try {
      await this.stopAgent();
      this.params = { domain, extension, password, wsServer };
      this.domain = domain;
      this.extension = extension;
      this.audio = audio;
      this.status(false, 'Conectando a Asterisk…');
      this.agent = new UserAgent({
        uri, authorizationUsername: extension, authorizationPassword: password,
        transportOptions: { server: wsServer, connectionTimeout: 8, maxReconnectionAttempts: 999, reconnectionTimeout: 5 },
        logLevel: 'error', logConfiguration: false,
        sessionDescriptionHandlerFactoryOptions: { constraints: { audio: true, video: false } },
        delegate: {
          onInvite: invitation => {
            if (this.session) { void invitation.reject({ statusCode: 486 }); return; }
            this.watch(invitation);
            this.emit({ type: 'incoming', id: invitation.id,
              number: invitation.remoteIdentity.uri.user || 'Desconocido', extension });
          },
          onDisconnect: () => {
            this.status(false, 'Conexión WSS perdida. Reconectando…');
            this.scheduleReconnect();
          },
        },
      });
      this.registerer = new Registerer(this.agent);
      this.registerer.stateChange.addListener(state => {
        this.status(state === RegistererState.Registered,
          state === RegistererState.Registered ? `Extensión ${extension} registrada` : 'Extensión no registrada');
        if (state === RegistererState.Registered && this.params) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(this.params));
        }
      });
      await this.agent.start();
      await this.registerer.register({ requestDelegate: {
        onReject: response => this.status(false, `Registro SIP rechazado (${response.message.statusCode})`),
      } });
    } catch (error) {
      await this.stopAgent();
      this.status(false, 'No se pudo conectar a Asterisk');
      throw error;
    } finally { this.connecting = false; }
  }

  private scheduleReconnect() {
    if (this.manualStop || !this.params || !this.audio) return;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      const p = this.params;
      if (!this.manualStop && p && this.audio && !this.registered) {
        void this.connect(p.domain, p.extension, p.password, p.wsServer, this.audio)
          .catch(() => this.scheduleReconnect());
      }
    }, 8000);
  }

  private async stopAgent() {
    const agent = this.agent;
    this.agent = undefined;
    this.registerer = undefined;
    if (agent) await agent.stop();
  }

  private watch(session: Session) {
    this.session = session;
    session.stateChange.addListener(state => {
      if (state === SessionState.Established) {
        const handler = session.sessionDescriptionHandler;
        if (handler instanceof Web.SessionDescriptionHandler && this.audio) {
          const stream = new MediaStream();
          handler.peerConnection?.getReceivers().forEach(receiver => {
            if (receiver.track) stream.addTrack(receiver.track);
          });
          this.audio.srcObject = stream;
          void this.audio.play().catch(() => this.status(this.registered, 'Pulsa reproducir audio para escuchar la llamada'));
        }
        this.emit({ type: 'answered', id: session.id });
      }
      if (state === SessionState.Terminated) {
        if (this.session === session) this.session = undefined;
        if (this.audio) { this.audio.pause(); this.audio.srcObject = null; }
        this.emit({ type: 'ended', id: session.id });
      }
    });
  }
  async answer() {
    const session = this.session;
    if (!(session instanceof Invitation)) throw new Error('No hay llamada SIP entrante');
    if (this.answering || session.state === SessionState.Establishing || session.state === SessionState.Established) return;
    if (session.state !== SessionState.Initial) throw new Error('La llamada ya ha finalizado');
    this.answering = true;
    try { await session.accept(); }
    finally { this.answering = false; }
  }
  async hangup() {
    const session = this.session;
    if (!session) throw new Error('No hay llamada SIP activa');
    if (session.state === SessionState.Established) await session.bye();
    else if (session instanceof Invitation) await session.reject();
    else if (session instanceof Inviter) await session.cancel();
  }
  async call(extension: string) {
    if (!this.agent || !this.registered) throw new Error('Conecta primero la extensión SIP');
    if (this.session) throw new Error('Ya existe una llamada SIP');
    if (!/^\d{1,15}$/.test(extension)) throw new Error('Extensión inválida');
    const uri = UserAgent.makeURI(`sip:${extension}@${this.domain}`)!;
    const session = new Inviter(this.agent, uri);
    this.watch(session);
    try { await session.invite(); }
    catch (error) { if (this.session === session) this.session = undefined; throw error; }
    return session.id;
  }
  async transfer(extension: string) {
    const session = this.session;
    if (!session) throw new Error('No hay llamada SIP activa');
    if (session.state !== SessionState.Established) throw new Error('La llamada debe estar contestada para transferir');
    if (!/^\d{1,15}$/.test(extension)) throw new Error('Extensión de destino inválida');
    const target = UserAgent.makeURI(`sip:${extension}@${this.domain}`);
    if (!target) throw new Error('URI de destino inválida');
    await session.refer(target);
  }
  mute(muted: boolean) {
    const handler = this.session?.sessionDescriptionHandler;
    if (handler instanceof Web.SessionDescriptionHandler) {
      handler.peerConnection?.getSenders().forEach(sender => { if (sender.track) sender.track.enabled = !muted; });
    }
  }
  async disconnect() {
    this.manualStop = true;
    this.params = undefined;
    clearTimeout(this.reconnectTimer);
    localStorage.removeItem(STORAGE_KEY);
    await this.stopAgent();
    this.status(false, 'Telefonía desconectada');
  }
}
export const sipService = new SIPService();

