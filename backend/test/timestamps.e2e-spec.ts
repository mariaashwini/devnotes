// Run this file with Node in a zone that isn't UTC. CI runs in UTC, the same
// zone as the database session, so without this a driver that reads DATETIME
// as local time would still look correct there. Set before the app (and its
// database connection) is created.
process.env.TZ = 'Asia/Kolkata'; // UTC+05:30

import request from 'supertest';
import { registerUser } from './helpers/auth.helper.js';
import { useTestApp } from './helpers/test-app.js';

describe('Timestamps (e2e)', () => {
  const ctx = useTestApp();

  it('FR-5: a new user\'s createdAt (join date) is within a few seconds of now, with Node outside UTC', async () => {
    expect(new Date().getTimezoneOffset()).not.toBe(0); // the TZ override took effect

    const { token, user } = await registerUser(ctx.app);

    // /auth/me reads the row back from the database
    const me = await request(ctx.app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    for (const createdAt of [user.createdAt, me.body.createdAt]) {
      const driftMs = Math.abs(new Date(createdAt).getTime() - Date.now());
      expect(driftMs).toBeLessThan(10_000);
    }
  });
});
