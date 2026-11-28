import { EventsGateway } from './events.gateway';

describe('Realtime authorization', () => {
  const jwt = { verifyAsync: jest.fn() };
  const database = { query: jest.fn() };
  let gateway: EventsGateway;
  let middleware: any;

  beforeEach(() => {
    jest.useFakeTimers();
    jwt.verifyAsync.mockReset().mockResolvedValue({ sub: 'user-id', exp: Math.floor(Date.now() / 1000) + 60 });
    database.query.mockReset().mockResolvedValue([{ id: 'user-id', rol: 'unidad', unidad_id: 'own-unit' }]);
    gateway = new EventsGateway(jwt as any, database as any);
    gateway.afterInit({ use: (fn: any) => { middleware = fn; } } as any);
  });
  afterEach(() => { jest.clearAllTimers(); jest.useRealTimers(); });

  it('rejects anonymous connections before they receive events', async () => {
    const next = jest.fn();
    await middleware({ handshake: { auth: {} }, data: {} }, next);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
    expect(database.query).not.toHaveBeenCalled();
  });

  it('rejects disabled users and invalid tokens', async () => {
    database.query.mockResolvedValue([]);
    const next = jest.fn();
    await middleware({ handshake: { auth: { token: 'valid' } }, data: {} }, next);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
    jwt.verifyAsync.mockRejectedValue(new Error('expired'));
    next.mockClear();
    await middleware({ handshake: { auth: { token: 'expired' } }, data: {} }, next);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });

  it('puts a unit only in its own room and disconnects on token expiry', async () => {
    const client = { id: 'socket-id', handshake: { auth: { token: 'valid' } }, data: {} as any, join: jest.fn(), disconnect: jest.fn(), once: jest.fn() };
    const next = jest.fn();
    await middleware(client, next);
    expect(next).toHaveBeenCalledWith();
    gateway.handleConnection(client as any);
    expect(client.join).toHaveBeenCalledWith('unit:own-unit');
    expect(client.join).not.toHaveBeenCalledWith('staff');
    await jest.advanceTimersByTimeAsync(60000);
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });

  it('disconnects a live socket when its permissions change', async () => {
    const client = { id: 'socket-id', handshake: { auth: { token: 'valid' } }, data: {} as any, join: jest.fn(), disconnect: jest.fn(), once: jest.fn() };
    await middleware(client, jest.fn());
    gateway.handleConnection(client as any);
    database.query.mockResolvedValue([{ id: 'user-id', rol: 'unidad', unidad_id: 'another-unit' }]);
    await jest.advanceTimersByTimeAsync(15000);
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });
});
