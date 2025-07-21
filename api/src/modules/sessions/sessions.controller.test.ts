import { jest } from '@jest/globals';
import supertest from 'supertest';
import { server, setupServer } from '../../index.js';

describe('Sessions Controller', () => {
  beforeAll(async () => {
    await setupServer();
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  it('should create a new session', async () => {
    const response = await supertest(server.server)
      .post('/sessions')
      .send({
        sessionId: 'test-session',
      });

    expect(response.status).toBe(200);
    expect(response.body.id).toBe('test-session');
  });

  it('should get session details', async () => {
    const response = await supertest(server.server).get('/sessions/test-session');

    expect(response.status).toBe(200);
    expect(response.body.id).toBe('test-session');
  });

  it('should release a session', async () => {
    const response = await supertest(server.server).post('/sessions/test-session/release');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });
});
