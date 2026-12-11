import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createTestApp } from './helpers/test-app.js';

describe('Security (e2e)', () => {
  let app: INestApplication<App>;
  let frontendUrl: string;

  beforeAll(async () => {
    app = await createTestApp();
    frontendUrl = app.get(ConfigService).getOrThrow<string>('FRONTEND_URL');
  });

  afterAll(async () => {
    await app.close();
  });

  it('NFR-5: only FRONTEND_URL gets a CORS header', async () => {
    const allowed = await request(app.getHttpServer())
      .get('/')
      .set('Origin', frontendUrl);
    expect(allowed.headers['access-control-allow-origin']).toBe(frontendUrl);

    const other = await request(app.getHttpServer())
      .get('/')
      .set('Origin', 'http://evil.example.com');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('NFR-5: CORS preflight (OPTIONS) allows FRONTEND_URL and gives no header to a foreign origin', async () => {
    const allowed = await request(app.getHttpServer())
      .options('/')
      .set('Origin', frontendUrl)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,authorization');
    expect(allowed.status).toBe(204);
    expect(allowed.headers['access-control-allow-origin']).toBe(frontendUrl);
    expect(allowed.headers['access-control-allow-methods']).toContain('POST');

    const other = await request(app.getHttpServer())
      .options('/')
      .set('Origin', 'http://evil.example.com')
      .set('Access-Control-Request-Method', 'POST');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('NFR-5: security headers are present', async () => {
    const res = await request(app.getHttpServer()).get('/');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['strict-transport-security']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
