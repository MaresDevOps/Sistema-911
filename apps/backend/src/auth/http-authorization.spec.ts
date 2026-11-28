import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module';
import { AsteriskService } from '../asterisk/asterisk.service';
import { IncidentsService } from '../incidents/incidents.service';
import { UnitsService } from '../units/units.service';
import { UsersService } from '../users/users.service';

describe('HTTP role boundaries', () => {
  let app: INestApplication;
  let jwt: JwtService;
  const incidents = { changeStatus: jest.fn().mockResolvedValue({ estado: 'RESUELTO' }) };
  const units = { recordActivity: jest.fn(), dispatch: jest.fn().mockResolvedValue({ success: true }), findMine: jest.fn().mockResolvedValue({ id: 'own-unit' }) };

  beforeAll(async () => {
    const database = {
      entityMetadatas: [], options: { type: 'postgres' }, getRepository: () => ({}),
      query: jest.fn(async (_sql: string, args: string[]) => [{ id: args[0], username: 'test', rol: args[0], unidad_id: 'own-unit' }]),
    };
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ConfigService).useValue({ get: (key: string, fallback?: unknown) => key === 'JWT_SECRET' ? 'test-only-secret-not-for-deployment-12345' : fallback })
      .overrideProvider(DataSource).useValue(database)
      .overrideProvider(AsteriskService).useValue({ getStatus: () => ({ connected: true, ari: true, host: 'private-host', app: 'private-app' }) })
      .overrideProvider(IncidentsService).useValue(incidents)
      .overrideProvider(UnitsService).useValue(units)
      .overrideProvider(UsersService).useValue({ findAll: () => [] })
      .compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    jwt = module.get(JwtService);
  });
  afterAll(async () => { if (app) await app.close(); });
  const token = (role: string) => `Bearer ${jwt.sign({ sub: role })}`;

  it('requires authentication for Asterisk status', async () => {
    await request(app.getHttpServer()).get('/api/system/asterisk').expect(401);
  });
  it('does not expose internal Asterisk addresses to console clients', async () => {
    const response = await request(app.getHttpServer()).get('/api/system/asterisk').set('Authorization', token('operador')).expect(200);
    expect(response.body).toEqual({ connected: true, ari: true });
  });
  it('blocks an operator from user administration and reporting', async () => {
    await request(app.getHttpServer()).get('/api/users').set('Authorization', token('operador')).expect(403);
    await request(app.getHttpServer()).get('/api/reports/summary').set('Authorization', token('operador')).expect(403);
  });
  it('allows only the administrator to list users', async () => {
    await request(app.getHttpServer()).get('/api/users').set('Authorization', token('supervisor')).expect(403);
    await request(app.getHttpServer()).get('/api/users').set('Authorization', token('admin')).expect(200);
  });
  it('blocks global incident and unit access for unit accounts', async () => {
    await request(app.getHttpServer()).get('/api/incidents').set('Authorization', token('unidad')).expect(403);
    await request(app.getHttpServer()).get('/api/units').set('Authorization', token('unidad')).expect(403);
    await request(app.getHttpServer()).get('/api/units/me').set('Authorization', token('unidad')).expect(200);
  });
  it('preserves operator completion and dispatch permissions', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    await request(app.getHttpServer()).patch(`/api/incidents/${id}/status`).set('Authorization', token('operador')).send({ status: 'RESUELTO' }).expect(200);
    await request(app.getHttpServer()).post(`/api/units/${id}/assign/${id}`).set('Authorization', token('operador')).expect(201);
  });
});
