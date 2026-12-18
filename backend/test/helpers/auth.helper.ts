import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';

export type RegisteredUser = {
  token: string;
  user: { id: string; username: string; createdAt: string };
};

export const TEST_PASSWORD = 'password123';

let counter = 0;

/** A valid, unique username (3–30 of a–z, 0–9, _). */
export function uniqueUsername(prefix = 'user'): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter}`.slice(0, 30);
}

/** Registers a user through POST /auth/register and returns its token. */
export async function registerUser(
  app: INestApplication<App>,
  username: string = uniqueUsername(),
  password: string = TEST_PASSWORD,
): Promise<RegisteredUser> {
  const res = await request(app.getHttpServer())
    .post('/auth/register')
    .send({ username, password });
  if (res.status !== 201) {
    throw new Error(
      `registerUser(${username}) failed: ${res.status} ${JSON.stringify(res.body)}`,
    );
  }
  return { token: res.body.accessToken, user: res.body.user };
}
