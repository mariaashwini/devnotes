import type { DataSource } from 'typeorm';
import { DatabaseTimeZoneCheck, type TimeZoneRow } from './database-time-zone.check.js';

/** A DatabaseTimeZoneCheck whose database answers with this row. */
function checkWith(row: TimeZoneRow): DatabaseTimeZoneCheck {
  const dataSource = { query: vi.fn(async () => [row]) };
  return new DatabaseTimeZoneCheck(dataSource as unknown as DataSource);
}

describe('DatabaseTimeZoneCheck', () => {
  it('FR-5: starts when the database session is UTC (+00:00, UTC, or SYSTEM on a UTC machine)', async () => {
    const utcRows: TimeZoneRow[] = [
      { zone: '+00:00', systemZone: 'IST', offsetMinutes: 0 },
      { zone: 'UTC', systemZone: 'UTC', offsetMinutes: '0' }, // the driver may send a string
      { zone: 'SYSTEM', systemZone: 'UTC', offsetMinutes: 0 },
    ];

    for (const row of utcRows) {
      await expect(checkWith(row).onApplicationBootstrap()).resolves.toBeUndefined();
    }
  });

  it('FR-5: refuses to start when the session is +05:30', async () => {
    const row = { zone: '+05:30', systemZone: 'UTC', offsetMinutes: 330 };

    await expect(checkWith(row).onApplicationBootstrap()).rejects.toThrow(
      'Database time zone is "+05:30"',
    );
  });

  it('FR-5: refuses to start when the session is SYSTEM on a machine that is not UTC', async () => {
    const rows: TimeZoneRow[] = [
      { zone: 'SYSTEM', systemZone: 'IST', offsetMinutes: 330 },
      // Europe/London in winter: offset 0 today, but +01:00 in summer
      { zone: 'SYSTEM', systemZone: 'GMT', offsetMinutes: 0 },
    ];

    for (const row of rows) {
      await expect(checkWith(row).onApplicationBootstrap()).rejects.toThrow(
        '--default-time-zone=+00:00',
      );
    }
  });
});
