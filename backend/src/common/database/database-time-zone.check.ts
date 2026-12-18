import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { DataSource } from 'typeorm';

/** What the time-zone query returns. */
export type TimeZoneRow = {
  zone: string; // @@session.time_zone, e.g. "+00:00", "UTC" or "SYSTEM"
  systemZone: string; // @@system_time_zone, used when zone is "SYSTEM"
  offsetMinutes: number | string; // NOW() minus UTC_TIMESTAMP(), in minutes
};

const TIME_ZONE_QUERY =
  'SELECT @@session.time_zone AS zone, @@system_time_zone AS systemZone, ' +
  'TIMESTAMPDIFF(MINUTE, UTC_TIMESTAMP(), NOW()) AS offsetMinutes';

// The names MariaDB may report for UTC.
const UTC_NAMES = ['+00:00', 'UTC', 'Etc/UTC'];

/**
 * True only if the database session is in UTC by name, not just today.
 * Checking the offset alone is not enough: a server on Europe/London has
 * offset 0 in winter but +01:00 in summer.
 */
export function isUtc(row: TimeZoneRow): boolean {
  if (Number(row.offsetMinutes) !== 0) {
    return false;
  }
  if (UTC_NAMES.includes(row.zone)) {
    return true;
  }
  // "SYSTEM" means: use the time zone of the machine MariaDB runs on.
  if (row.zone === 'SYSTEM' && UTC_NAMES.includes(row.systemZone)) {
    return true;
  }
  return false;
}

/**
 * Refuses to start the app unless the database session time zone is UTC.
 *
 * Why: created_at is filled in by MariaDB (DEFAULT CURRENT_TIMESTAMP) in its
 * session time zone, and the app reads every DATETIME as UTC (timezone: 'Z').
 * A database in another zone would shift every join date by its offset.
 */
@Injectable()
export class DatabaseTimeZoneCheck implements OnApplicationBootstrap {
  constructor(private readonly dataSource: DataSource) {}

  async onApplicationBootstrap(): Promise<void> {
    const rows = await this.dataSource.query<TimeZoneRow[]>(TIME_ZONE_QUERY);
    const row = rows[0];

    if (!isUtc(row)) {
      throw new Error(
        `Database time zone is "${row.zone}" (system "${row.systemZone}", ` +
          `${row.offsetMinutes} minutes from UTC), but DevNotes stores DATETIME ` +
          'as UTC. Start MariaDB with --default-time-zone=+00:00 ' +
          '(see docker-compose.yml) or, for a native MariaDB install, add ' +
          "default_time_zone='+00:00' under [mysqld] in my.ini and restart MariaDB.",
      );
    }
  }
}
