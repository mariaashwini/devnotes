import { validate } from './env.validation.js';

const validEnv = {
  DB_HOST: '127.0.0.1',
  DB_PORT: '3306',
  DB_USER: 'devnotes',
  DB_PASSWORD: 'devnotes',
  DB_NAME: 'devnotes',
  JWT_SECRET: 'a-test-secret-that-is-at-least-32-characters',
  JWT_EXPIRES_IN: '1h',
  FRONTEND_URL: 'http://localhost:5173',
};

describe('validate', () => {
  it('NFR-7: validate() throws when a variable is missing', () => {
    const { JWT_SECRET: _omitted, ...withoutSecret } = validEnv;

    expect(() => validate(withoutSecret)).toThrow(/JWT_SECRET is missing/);
  });

  it('NFR-5: validate() rejects a FRONTEND_URL with a trailing slash or a path', () => {
    for (const FRONTEND_URL of ['http://localhost:5173/', 'http://localhost:5173/app']) {
      expect(() => validate({ ...validEnv, FRONTEND_URL })).toThrow(
        /FRONTEND_URL must be an origin only/,
      );
    }
    expect(() => validate(validEnv)).not.toThrow();
  });

  it('NFR-2: validate() requires JWT_EXPIRES_IN to be a number followed by s, m, h or d', () => {
    for (const JWT_EXPIRES_IN of ['1 hour', 'h', '1w', '60', '-1h']) {
      expect(() => validate({ ...validEnv, JWT_EXPIRES_IN })).toThrow(
        /JWT_EXPIRES_IN must be a number followed by s, m, h or d/,
      );
    }
    for (const JWT_EXPIRES_IN of ['3600s', '60m', '1h', '7d']) {
      expect(() => validate({ ...validEnv, JWT_EXPIRES_IN })).not.toThrow();
    }
  });
});
