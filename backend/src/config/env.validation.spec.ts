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
});
