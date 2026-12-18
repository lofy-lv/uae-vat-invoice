import { Writable } from 'node:stream';
import express from 'express';
import pinoHttp from 'pino-http';
import request from 'supertest';
import app, { httpLoggerOptions } from '../src/app.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

describe('app skeleton', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { status: 'ok' } });
  });

  it('unknown routes return 404 with the error shape', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: expect.any(String), details: null },
    });
  });

  it('malformed JSON returns 400 VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('bodies over 100kb are rejected', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ text: 'x'.repeat(110 * 1024) }));

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('error handler', () => {
  it('turns a lost optimistic-concurrency race into 409 INVALID_STATE', async () => {
    const mini = express();
    mini.get('/race', () => {
      // The same name Mongoose gives a save that matched no document at the loaded version.
      throw Object.assign(new Error('No matching document found'), { name: 'VersionError' });
    });
    mini.use(errorHandler);

    const res = await request(mini).get('/race');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVALID_STATE');
  });
});

describe('request logging', () => {
  it('hides session tokens in request and response headers', async () => {
    const lines = [];
    const stream = new Writable({
      write(chunk, _encoding, done) {
        lines.push(chunk.toString());
        done();
      },
    });
    const logged = express();
    logged.use(pinoHttp(httpLoggerOptions, stream));
    logged.get('/login', (_req, res) => res.cookie('session', 'issued-token').end());

    await request(logged)
      .get('/login')
      .set('Cookie', 'session=sent-token')
      .set('Authorization', 'Bearer header-token');

    const output = lines.join('');
    expect(output).toContain('request completed');
    expect(output).toContain('[Redacted]');
    expect(output).not.toMatch(/sent-token|issued-token|header-token/);
  });
});
