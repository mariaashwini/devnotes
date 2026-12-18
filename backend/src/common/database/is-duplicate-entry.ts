import { QueryFailedError } from 'typeorm';

/**
 * True if a query failed because a unique index already holds the value
 * (MariaDB error ER_DUP_ENTRY), for example a username that is taken.
 */
export function isDuplicateEntry(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }
  const driverError = error.driverError as { code?: string } | undefined;
  return driverError?.code === 'ER_DUP_ENTRY';
}
