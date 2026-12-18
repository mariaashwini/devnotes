import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { DataSource } from 'typeorm';
import {
  registerUser,
  TEST_PASSWORD,
  uniqueUsername,
} from './helpers/auth.helper.js';
import { expectNoPasswordHash } from './helpers/secrets.helper.js';
import { useTestApp } from './helpers/test-app.js';

const USERNAME_MESSAGE = 'Username must be 3–30 letters, numbers or underscores';
const PASSWORD_MESSAGE = 'Password must be 8–72 characters (max 72 bytes)';
const INVALID_LOGIN = 'Invalid username or password';

/** The decoded header or payload (part 0 or 1) of a JWT. */
function decodeTokenPart(token: string, part: 0 | 1): Record<string, unknown> {
  const text = Buffer.from(token.split('.')[part], 'base64url').toString('utf8');
  return JSON.parse(text);
}

/** Encodes an object as one base64url part of a JWT. */
function encodeTokenPart(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

/** Re-encodes a token's payload but keeps its original signature. */
function tamperPayload(token: string, changes: Record<string, unknown>): string {
  const [header, payload, signature] = token.split('.');
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  const forged = Buffer.from(JSON.stringify({ ...claims, ...changes })).toString(
    'base64url',
  );
  return [header, forged, signature].join('.');
}

describe('Auth (e2e)', () => {
  const ctx = useTestApp(); // throttling off: NFR-3 has its own app below
  const http = () => request(ctx.app.getHttpServer());

  describe('POST /auth/register', () => {
    it('FR-1: 201 with accessToken and user; username stored trimmed and lowercase', async () => {
      const res = await http()
        .post('/auth/register')
        .send({ username: '  MiXeD_Case_1  ', password: TEST_PASSWORD })
        .expect(201);

      expect(res.body).toEqual({
        accessToken: expect.any(String),
        user: {
          id: expect.any(String),
          username: 'mixed_case_1',
          createdAt: expect.any(String),
        },
      });
      const rows = await ctx.app
        .get(DataSource)
        .query('SELECT `username` FROM `users` WHERE `id` = ?', [res.body.user.id]);
      expect(rows).toEqual([{ username: 'mixed_case_1' }]);
    });

    it('FR-1: a taken username gives 409 "Username already taken", also in other case', async () => {
      await registerUser(ctx.app, 'ravi');

      for (const username of ['ravi', ' RAVI ']) {
        const res = await http()
          .post('/auth/register')
          .send({ username, password: TEST_PASSWORD })
          .expect(409);
        expect(res.body.message).toBe('Username already taken');
      }
    });

    it('FR-1: a bad username and password give 400 with one message per field', async () => {
      const cases: [Record<string, unknown>, string[]][] = [
        [{ username: 'a!', password: 'short' }, [USERNAME_MESSAGE, PASSWORD_MESSAGE]],
        [{ username: 'ab', password: TEST_PASSWORD }, [USERNAME_MESSAGE]],
        [{ username: 'a'.repeat(31), password: TEST_PASSWORD }, [USERNAME_MESSAGE]],
        [{ username: 'valid_name', password: 'a'.repeat(73) }, [PASSWORD_MESSAGE]],
        [{ username: 'valid_name', password: 'é'.repeat(72) }, [PASSWORD_MESSAGE]],
        // 40 emoji: 40 characters for @Length, but 160 bytes in UTF-8
        [{ username: 'valid_name', password: '😀'.repeat(40) }, [PASSWORD_MESSAGE]],
        [{}, [USERNAME_MESSAGE, PASSWORD_MESSAGE]],
      ];

      for (const [body, messages] of cases) {
        const res = await http().post('/auth/register').send(body).expect(400);
        expect(res.body.message).toEqual(messages);
      }
    });

    it('FR-1: an unknown field in the body gives 400 (forbidNonWhitelisted)', async () => {
      const res = await http()
        .post('/auth/register')
        .send({ username: 'sneaky', password: TEST_PASSWORD, role: 'admin' })
        .expect(400);

      expect(res.body.message).toEqual(['property role should not exist']);
      const rows = await ctx.app.get(DataSource).query('SELECT COUNT(*) AS n FROM `users`');
      expect(Number(rows[0].n)).toBe(0);
    });
  });

  describe('POST /auth/login', () => {
    it('FR-2: correct details give 200 with accessToken and user', async () => {
      const { user } = await registerUser(ctx.app, 'login_ok');

      const res = await http()
        .post('/auth/login')
        .send({ username: ' Login_OK ', password: TEST_PASSWORD })
        .expect(200);

      expect(res.body).toEqual({ accessToken: expect.any(String), user });
    });

    it('FR-2: a missing, empty or oversized field gives 400 with one message per field', async () => {
      const cases: [Record<string, unknown>, string[]][] = [
        [{}, ['Username is required', 'Password is required']],
        [{ username: '   ', password: '' }, ['Username is required', 'Password is required']],
        [{ username: 'a'.repeat(101), password: TEST_PASSWORD }, ['Username is too long']],
        [{ username: 'ravi', password: 'a'.repeat(201) }, ['Password is too long']],
      ];

      for (const [body, messages] of cases) {
        const res = await http().post('/auth/login').send(body).expect(400);
        expect(res.body.message).toEqual(messages);
      }
    });

    it('FR-2: a wrong password and an unknown user give the same 401 message', async () => {
      await registerUser(ctx.app, 'login_check');

      const wrongPassword = await http()
        .post('/auth/login')
        .send({ username: 'login_check', password: 'wrong-password' })
        .expect(401);
      const unknownUser = await http()
        .post('/auth/login')
        .send({ username: 'nobody_here', password: TEST_PASSWORD })
        .expect(401);

      expect(wrongPassword.body).toEqual(unknownUser.body);
      expect(wrongPassword.body.message).toBe(INVALID_LOGIN);
    });
  });

  describe('GET /auth/me', () => {
    it('FR-4: 200 with the user for a valid token', async () => {
      const { token, user } = await registerUser(ctx.app);

      const res = await http()
        .get('/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body).toEqual(user);
    });

    it('FR-4: 401 without a token', async () => {
      await http().get('/auth/me').expect(401);
      await registerUser(ctx.app);
      await http().get('/auth/me').set('Authorization', 'Bearer').expect(401);
    });

    it('FR-4: 401 with a tampered token', async () => {
      const { token } = await registerUser(ctx.app, 'victim');
      const { user: other } = await registerUser(ctx.app, 'attacker');
      const forgedSecret = await new JwtService({
        secret: 'not-the-real-secret-but-long-enough-123',
      }).signAsync({ sub: other.id, username: other.username });

      for (const bad of [
        tamperPayload(token, { username: 'attacker', sub: other.id }),
        forgedSecret,
        `${token}x`,
        'not.a.jwt',
      ]) {
        await http().get('/auth/me').set('Authorization', `Bearer ${bad}`).expect(401);
      }
    });

    it('FR-4: 401 with an expired token', async () => {
      const { user } = await registerUser(ctx.app);
      // Signed with the app's real secret, but expired a minute ago
      const expired = await ctx.app
        .get(JwtService)
        .signAsync({ sub: user.id, username: user.username }, { expiresIn: -60 });

      await http().get('/auth/me').set('Authorization', `Bearer ${expired}`).expect(401);
    });
  });

  describe('NFR-2: token signing and lifetime', () => {
    it('NFR-2: a real token is signed with HS256 and expires 1 hour (3600 s) after it was issued', async () => {
      const { token } = await registerUser(ctx.app);

      const header = decodeTokenPart(token, 0);
      const payload = decodeTokenPart(token, 1);

      expect(header.alg).toBe('HS256');
      expect(typeof payload.iat).toBe('number');
      expect(typeof payload.exp).toBe('number');
      expect((payload.exp as number) - (payload.iat as number)).toBe(3600);
    });

    it('NFR-2: an alg "none" token and an HS512 token signed with the real secret both give 401', async () => {
      const { user } = await registerUser(ctx.app);
      const claims = { sub: user.id, username: user.username };

      // No signature at all: "header.payload." with alg none
      const unsignedHeader = encodeTokenPart({ alg: 'none', typ: 'JWT' });
      const unsignedPayload = encodeTokenPart({ ...claims, iat: Math.floor(Date.now() / 1000) });
      const algNone = `${unsignedHeader}.${unsignedPayload}.`;

      // The app's own JwtService and secret, but a different algorithm
      const hs512 = await ctx.app.get(JwtService).signAsync(claims, { algorithm: 'HS512' });
      expect(decodeTokenPart(hs512, 0).alg).toBe('HS512'); // really HS512

      for (const bad of [algNone, hs512]) {
        await http().get('/auth/me').set('Authorization', `Bearer ${bad}`).expect(401);
      }
    });
  });

  describe('NFR-1: password storage', () => {
    it('NFR-1: the stored password_hash is a bcrypt hash ($2b$12$…), not the password', async () => {
      const { user } = await registerUser(ctx.app);

      const [row] = await ctx.app
        .get(DataSource)
        .query('SELECT `password_hash` AS hash FROM `users` WHERE `id` = ?', [user.id]);

      expect(row.hash).toMatch(/^\$2b\$12\$[./A-Za-z0-9]{53}$/);
      expect(row.hash).not.toContain(TEST_PASSWORD);
    });

    it('NFR-1: no response body from any auth or users endpoint contains password_hash or a hash', async () => {
      const username = uniqueUsername('secrets');
      const register = await http()
        .post('/auth/register')
        .send({ username, password: TEST_PASSWORD });
      const token = register.body.accessToken as string;

      const responses = [
        register,
        await http().post('/auth/register').send({ username, password: TEST_PASSWORD }), // 409
        await http().post('/auth/register').send({ username: 'x', password: 'y' }), // 400
        await http().post('/auth/login').send({ username, password: TEST_PASSWORD }), // 200
        await http().post('/auth/login').send({ username, password: 'wrong-password' }), // 401
        await http().get('/auth/me').set('Authorization', `Bearer ${token}`), // 200
        await http().get('/auth/me'), // 401
        await http().get('/users'), // 200
        await http().get('/users?limit=1'), // 200, with nextCursor
        await http().get('/users?cursor=garbage!'), // 400
      ];

      expect(responses.map((res) => res.status)).toEqual([
        201, 409, 400, 200, 401, 200, 401, 200, 200, 400,
      ]);
      for (const res of responses) {
        expectNoPasswordHash(res);
      }
    });
  });
});

// Production limits. Each describe gets its own app, so its counters start at
// zero and don't depend on what other tests sent.
describe('Auth rate limits (e2e): login', () => {
  const ctx = useTestApp({ throttling: 'real' });
  const http = () => request(ctx.app.getHttpServer());

  it('NFR-3: the 6th login within a minute gives 429', async () => {
    await registerUser(ctx.app, 'throttled');

    // Wrong and right passwords both count as attempts: odd attempts use the
    // right password (200), even ones a wrong password (401).
    for (let attempt = 1; attempt <= 5; attempt++) {
      const isOddAttempt = attempt % 2 === 1;
      let password = 'wrong-password';
      let expectedStatus = 401;
      if (isOddAttempt) {
        password = TEST_PASSWORD;
        expectedStatus = 200;
      }

      const res = await http().post('/auth/login').send({ username: 'throttled', password });
      expect(res.status).toBe(expectedStatus);
    }

    await http()
      .post('/auth/login')
      .send({ username: 'throttled', password: TEST_PASSWORD })
      .expect(429);
  });
});

describe('Auth rate limits (e2e): register', () => {
  const ctx = useTestApp({ throttling: 'real' });
  const http = () => request(ctx.app.getHttpServer());

  it('NFR-3: the 6th register within a minute gives 429', async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      await http()
        .post('/auth/register')
        .send({ username: `reg_limit_${attempt}`, password: TEST_PASSWORD })
        .expect(201);
    }

    await http()
      .post('/auth/register')
      .send({ username: 'reg_limit_6', password: TEST_PASSWORD })
      .expect(429);
  });

  it('NFR-3: other endpoints are not held to the 5-per-minute limit', async () => {
    // Runs after the 6 registers above, in the same app
    await http().get('/users').expect(200);
    for (let i = 0; i < 6; i++) {
      await http().get('/users').expect(200);
    }
  });
});
