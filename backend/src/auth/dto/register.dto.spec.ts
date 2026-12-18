import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { RegisterDto } from './register.dto.js';

const PASSWORD_MESSAGE = 'Password must be 8–72 characters (max 72 bytes)';

// Same options as the global pipe in configure-app.ts
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});
const validateBody = (body: Record<string, unknown>) =>
  pipe.transform(body, { type: 'body', metatype: RegisterDto });

/** The messages of a rejected body (fails the test if it was accepted). */
async function messagesFor(body: Record<string, unknown>): Promise<string[]> {
  const error = await validateBody(body).then(
    () => {
      throw new Error('expected the body to be rejected');
    },
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(BadRequestException);
  const response = (error as BadRequestException).getResponse() as {
    message: string[];
  };
  return response.message;
}

describe('RegisterDto', () => {
  it('NFR-1: a password of 72 characters but more than 72 bytes is rejected with one message', async () => {
    const password = 'é'.repeat(72); // 72 characters, 144 bytes in UTF-8
    expect(password).toHaveLength(72);
    expect(Buffer.byteLength(password, 'utf8')).toBe(144);

    expect(await messagesFor({ username: 'ravi', password })).toEqual([
      PASSWORD_MESSAGE,
    ]);
  });

  it('FR-1: a password of 40 emoji (40 characters, 160 bytes) is rejected with one message', async () => {
    const password = '😀'.repeat(40); // each emoji is 2 UTF-16 units and 4 bytes
    expect(password).toHaveLength(80); // value.length counts 80, @Length counts 40
    expect(Buffer.byteLength(password, 'utf8')).toBe(160);

    expect(await messagesFor({ username: 'ravi', password })).toEqual([
      PASSWORD_MESSAGE,
    ]);
  });

  it('NFR-1: a password of exactly 72 bytes is accepted, also with "é"', async () => {
    for (const password of ['a'.repeat(72), 'é'.repeat(36)]) {
      expect(Buffer.byteLength(password, 'utf8')).toBe(72);
      await expect(validateBody({ username: 'ravi', password })).resolves.toEqual({
        username: 'ravi',
        password,
      });
    }
  });

  it('FR-1: a password that is too short, too long or not a string gives the message once', async () => {
    for (const password of ['a'.repeat(7), 'a'.repeat(73), 'é'.repeat(73), 12345678, undefined]) {
      expect(await messagesFor({ username: 'ravi', password })).toEqual([
        PASSWORD_MESSAGE,
      ]);
    }
  });
});
