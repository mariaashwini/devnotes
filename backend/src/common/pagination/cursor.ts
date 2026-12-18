import { BadRequestException } from '@nestjs/common';
import type { Page } from './page.type.js';

// Buffer.from(…, 'base64url') silently skips characters it doesn't know,
// so the alphabet is checked first.
const BASE64URL = /^[A-Za-z0-9_-]+$/;

/** The sort values of an item, as JSON, then base64url. Opaque to the client. */
export function encodeCursor(values: object): string {
  return Buffer.from(JSON.stringify(values), 'utf8').toString('base64url');
}

/**
 * Decodes a cursor made by encodeCursor. Throws 400 "Invalid cursor" if it
 * isn't base64url, isn't JSON, or fails the list's shape check.
 */
export function decodeCursor<T>(
  cursor: string,
  isValidShape: (value: unknown) => value is T,
): T {
  if (!BASE64URL.test(cursor)) {
    throw new BadRequestException('Invalid cursor');
  }

  let value: unknown;
  try {
    value = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  } catch {
    throw new BadRequestException('Invalid cursor');
  }

  if (!isValidShape(value)) {
    throw new BadRequestException('Invalid cursor');
  }
  return value;
}

/**
 * Turns limit + 1 fetched rows into a page: if the extra row is there, drop it
 * and point nextCursor at the last kept item; otherwise this is the last page.
 */
export function buildPage<T>(
  rows: T[],
  limit: number,
  toCursorValues: (row: T) => object,
): Page<T> {
  if (rows.length <= limit) {
    return { items: rows, nextCursor: null };
  }
  const items = rows.slice(0, limit);
  return {
    items,
    nextCursor: encodeCursor(toCursorValues(items[items.length - 1])),
  };
}
