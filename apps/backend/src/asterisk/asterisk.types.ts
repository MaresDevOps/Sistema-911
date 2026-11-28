export interface AriCaller {
  name: string;
  number: string;
}

export interface AriDialplan {
  context: string;
  exten: string;
  priority: number;
}

export interface AriChannel {
  id: string;
  name: string;
  state: string;
  caller: AriCaller;
  connected?: AriCaller;
  creationtime?: string;
  dialplan?: AriDialplan;
}

export interface AriStasisStartEvent {
  type: 'StasisStart';
  timestamp: string;
  args: string[];
  channel: AriChannel;
}

export interface AriStasisEndEvent {
  type: 'StasisEnd';
  timestamp: string;
  channel: AriChannel;
}

export interface AriChannelStateChangeEvent {
  type: 'ChannelStateChange';
  timestamp: string;
  channel: AriChannel;
}

export interface AriChannelDestroyedEvent {
  type: 'ChannelDestroyed';
  timestamp: string;
  channel: AriChannel;
}

export interface AsteriskSystemStatus {
  connected: boolean;
  host: string;
  ari: boolean;
  app: string;
  activeChannelsCount: number;
  error?: string;
}
