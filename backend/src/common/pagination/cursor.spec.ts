import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { buildPage, decodeCursor, encodeCursor } from './cursor.js';
import { MAX_CURSOR_LENGTH, PageQueryDto } from './page-query.dto.js';

type UsernameCursor = { username: string };

function isUsernameCursor(value: unknown): value is UsernameCursor {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const username = (value as { username?: unknown }).username;
  return typeof username === 'string';
}

/** Encodes any text as base64url, to build cursors the helper didn't make. */
const toBase64url = (text: string) =>
  Buffer.from(text, 'utf8').toString('base64url');

/** Expects decodeCursor to throw 400 "Invalid cursor". */
function expectInvalidCursor(cursor: string) {
  let error: unknown;
  try {
    decodeCursor(cursor, isUsernameCursor);
  } catch (caught) {
    error = caught;
  }
  expect(error).toBeInstanceOf(BadRequestException);
  expect((error as BadRequestException).getStatus()).toBe(400);
  expect((error as BadRequestException).message).toBe('Invalid cursor');
}

describe('encodeCursor / decodeCursor', () => {
  it('NFR-8: encode/decode round trip', () => {
    const values = { username: 'zoë_ünïcode' };

    const cursor = encodeCursor(values);

    expect(cursor).toMatch(/^[A-Za-z0-9_-]+$/); // base64url: no +, / or =
    expect(decodeCursor(cursor, isUsernameCursor)).toEqual(values);
  });

  it('NFR-8: rejects a cursor that isn\'t base64url (400)', () => {
    for (const cursor of ['', '!!!', 'abc+/def==', 'has space']) {
      expectInvalidCursor(cursor);
    }
  });

  it('NFR-8: rejects a cursor that isn\'t JSON (400)', () => {
    for (const text of ['not json', '{username:', "{'username':'a'}"]) {
      expectInvalidCursor(toBase64url(text));
    }
  });

  it('NFR-8: rejects a cursor that has the wrong shape (400)', () => {
    for (const json of ['null', '42', '"alice"', '[]', '{}', '{"username":7}', '{"name":"a"}']) {
      expectInvalidCursor(toBase64url(json));
    }
  });
});

describe('buildPage', () => {
  const rows = (...names: string[]) => names.map((username) => ({ username }));
  const toCursorValues = (row: UsernameCursor) => ({ username: row.username });

  it('NFR-9: buildPage returns nextCursor only when there is an extra row', () => {
    // limit + 1 rows: drop the extra one, cursor points at the last kept item
    const page = buildPage(rows('a', 'b', 'c'), 2, toCursorValues);
    expect(page.items).toEqual(rows('a', 'b'));
    expect(page.nextCursor).not.toBeNull();
    expect(decodeCursor(page.nextCursor!, isUsernameCursor)).toEqual({
      username: 'b',
    });

    // exactly limit rows, fewer, or none: no next page
    for (const input of [rows('a', 'b'), rows('a'), rows()]) {
      const lastPage = buildPage(input, 2, toCursorValues);
      expect(lastPage.items).toEqual(input);
      expect(lastPage.nextCursor).toBeNull();
    }
  });
});

describe('PageQueryDto', () => {
  // Same options as the global pipe in configure-app.ts
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
  const validateQuery = (query: Record<string, string>) =>
    pipe.transform(query, { type: 'query', metatype: PageQueryDto });

  it("NFR-8: limit 0, 51 and 'abc' are rejected; no limit is allowed", async () => {
    for (const limit of ['0', '51', 'abc', '2.5', '1e1', '']) {
      const error = await validateQuery({ limit }).catch((caught) => caught);
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        message: ['limit must be between 1 and 50'],
      });
    }

    await expect(validateQuery({})).resolves.toEqual({});
    await expect(validateQuery({ limit: '1' })).resolves.toEqual({ limit: 1 });
    await expect(
      validateQuery({ limit: '50', cursor: 'abc' }),
    ).resolves.toEqual({ limit: 50, cursor: 'abc' });
  });

  it('NFR-8: a cursor longer than 200 characters gives 400 "Invalid cursor"; 200 is fine', async () => {
    expect(MAX_CURSOR_LENGTH).toBe(200);
    const tooLong = 'a'.repeat(201);
    const longest = 'a'.repeat(200);

    const error = await validateQuery({ cursor: tooLong }).catch((caught) => caught);
    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toMatchObject({
      message: ['Invalid cursor'],
    });

    await expect(validateQuery({ cursor: longest })).resolves.toEqual({ cursor: longest });
  });

  it("NFR-8: limit=abc gives the message 'limit must be between 1 and 50' exactly once", async () => {
    const error = await validateQuery({ limit: 'abc' }).catch((caught) => caught);

    expect(error).toBeInstanceOf(BadRequestException);
    const body = JSON.stringify((error as BadRequestException).getResponse());
    expect(body.split('limit must be between 1 and 50').length - 1).toBe(1);
  });
});
