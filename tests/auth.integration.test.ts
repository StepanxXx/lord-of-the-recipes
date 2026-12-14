import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import prisma from '../src/config/prisma.js';

const TEST_PASSWORD = 'StrongPass123';
const createdEmails: string[] = [];

const makeEmail = (prefix: string): string => {
  const email = `vitest-auth-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  createdEmails.push(email);
  return email;
};

const extractRefreshCookie = (setCookieHeader: string | string[] | undefined): string => {
  const cookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const refreshCookie = cookies.find(cookie => cookie.startsWith('refreshToken='));
  expect(refreshCookie).toBeDefined();
  return refreshCookie!.split(';')[0];
};

describe('Auth lifecycle, security headers, and CORS', () => {
  afterAll(async () => {
    if (createdEmails.length) {
      await prisma.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await prisma.$disconnect();
  });

  it('returns security headers and X-Request-Id without X-Powered-By', async () => {
    const res = await request(app).get('/api/health').set('X-Request-Id', 'vitest-req-123');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-request-id']).toBe('vitest-req-123');
  });

  it('enforces CORS policy and handles preflight without X-Powered-By', async () => {
    const allowedOrigin = (process.env.FRONTEND_URL ?? 'http://localhost:5173')
      .split(',')[0]
      .trim();

    const preflight = await request(app)
      .options('/api/auth/login')
      .set('Origin', allowedOrigin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type, Authorization');

    expect(preflight.status).toBe(204);
    expect(preflight.headers['x-powered-by']).toBeUndefined();
    expect(preflight.headers['access-control-allow-origin']).toBe(allowedOrigin);
    expect(preflight.headers['access-control-allow-credentials']).toBe('true');

    const disallowed = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil-origin.example.com');

    expect(disallowed.status).toBe(403);
    expect(disallowed.body).toEqual({ message: 'Origin not allowed' });
  });

  it('validates register input and rejects duplicate email with 409', async () => {
    const invalid = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'bad-email', password: '123', role: 'admin' });

    expect(invalid.status).toBe(400);
    expect(invalid.body).toEqual({ message: expect.any(String) });
    expect(invalid.body.message).toContain('"email" must be a valid email');
    expect(invalid.body.message).toContain('"role" is not allowed');

    const email = makeEmail('dup');
    const first = await request(app)
      .post('/api/auth/register')
      .send({ name: 'First User', email, password: TEST_PASSWORD });

    expect(first.status).toBe(201);
    expect(first.body.accessToken).toEqual(expect.any(String));
    expect(first.body).not.toHaveProperty('refreshToken');

    const duplicate = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Second User', email, password: TEST_PASSWORD });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({ message: 'Email in use' });
  });

  it('supports cookie-mode register, rotation, and rejects reused old cookie', async () => {
    const email = makeEmail('cookie');

    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Cookie User', email, password: TEST_PASSWORD });

    expect(reg.status).toBe(201);
    expect(reg.body.accessToken).toEqual(expect.any(String));
    expect(reg.body).not.toHaveProperty('refreshToken');

    const firstCookieHeader = Array.isArray(reg.headers['set-cookie'])
      ? reg.headers['set-cookie'].join('; ')
      : String(reg.headers['set-cookie'] ?? '');
    expect(firstCookieHeader).toContain('HttpOnly');
    expect(firstCookieHeader).toContain('Path=/api/auth');

    const firstCookie = extractRefreshCookie(reg.headers['set-cookie']);

    const missingCookieRefresh = await request(app).post('/api/auth/refresh');
    expect(missingCookieRefresh.status).toBe(401);

    const rotated = await request(app).post('/api/auth/refresh').set('Cookie', firstCookie);
    expect(rotated.status).toBe(200);
    expect(rotated.body.accessToken).toEqual(expect.any(String));
    expect(rotated.body).not.toHaveProperty('refreshToken');

    const secondCookie = extractRefreshCookie(rotated.headers['set-cookie']);
    expect(secondCookie).not.toBe(firstCookie);

    const replayOldCookie = await request(app).post('/api/auth/refresh').set('Cookie', firstCookie);
    expect(replayOldCookie.status).toBe(401);

    const profileRes = await request(app)
      .get('/api/users/current')
      .set('Authorization', `Bearer ${rotated.body.accessToken}`);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.email).toBe(email);
  });

  it('supports body-mode login, token rotation, single-device logout, and logout-all', async () => {
    const email = makeEmail('multi');

    const reg = await request(app)
      .post('/api/auth/register')
      .set('X-Refresh-Token-Transport', 'body')
      .send({ name: 'Multi Device User', email, password: TEST_PASSWORD });

    expect(reg.status).toBe(201);
    expect(reg.body.accessToken).toEqual(expect.any(String));
    expect(reg.body.refreshToken).toEqual(expect.any(String));

    const wrongPass = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'WrongPassword123' });
    expect(wrongPass.status).toBe(401);

    const device2 = await request(app)
      .post('/api/auth/login')
      .set('X-Refresh-Token-Transport', 'body')
      .send({ email, password: TEST_PASSWORD });

    expect(device2.status).toBe(200);
    expect(device2.body.accessToken).toEqual(expect.any(String));
    expect(device2.body.refreshToken).toEqual(expect.any(String));

    const device3 = await request(app)
      .post('/api/auth/login')
      .set('X-Refresh-Token-Transport', 'body')
      .send({ email, password: TEST_PASSWORD });
    expect(device3.status).toBe(200);

    // Body-mode refresh rotation + old token replay rejection
    const rotated = await request(app)
      .post('/api/auth/refresh')
      .set('X-Refresh-Token-Transport', 'body')
      .send({ refreshToken: device2.body.refreshToken });

    expect(rotated.status).toBe(200);
    expect(rotated.body.accessToken).toEqual(expect.any(String));
    expect(rotated.body.refreshToken).toEqual(expect.any(String));
    expect(rotated.body.refreshToken).not.toBe(device2.body.refreshToken);

    const replay = await request(app)
      .post('/api/auth/refresh')
      .set('X-Refresh-Token-Transport', 'body')
      .send({ refreshToken: device2.body.refreshToken });
    expect(replay.status).toBe(401);

    // Logout device 1 only — devices 2 and 3 must stay authenticated
    const logoutDevice1 = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${reg.body.accessToken}`);
    expect(logoutDevice1.status).toBe(204);

    const device1AfterLogout = await request(app)
      .get('/api/users/current')
      .set('Authorization', `Bearer ${reg.body.accessToken}`);
    expect(device1AfterLogout.status).toBe(401);

    const device2StillActive = await request(app)
      .get('/api/users/current')
      .set('Authorization', `Bearer ${rotated.body.accessToken}`);
    expect(device2StillActive.status).toBe(200);

    // Logout-all revokes all remaining sessions (device 2 and device 3)
    const logoutAll = await request(app)
      .post('/api/auth/logout-all')
      .set('Authorization', `Bearer ${rotated.body.accessToken}`);
    expect(logoutAll.status).toBe(204);

    const device2AfterLogoutAll = await request(app)
      .get('/api/users/current')
      .set('Authorization', `Bearer ${rotated.body.accessToken}`);
    expect(device2AfterLogoutAll.status).toBe(401);

    const device3AfterLogoutAll = await request(app)
      .get('/api/users/current')
      .set('Authorization', `Bearer ${device3.body.accessToken}`);
    expect(device3AfterLogoutAll.status).toBe(401);
  });
});
