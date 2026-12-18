import bcrypt from 'bcrypt';
import request from 'supertest';
import { UsersService } from '../src/users/users.service.js';
import { expectNoPasswordHash } from './helpers/secrets.helper.js';
import { useTestApp } from './helpers/test-app.js';

type UserItem = { id: string; username: string; createdAt: string };
type UsersPage = { items: UserItem[]; nextCursor: string | null };

// 25 distinct usernames. Letters only after the shared prefix, so plain JS
// sorting gives the same A–Z order as the database.
const USERNAMES = [
  'member_az', 'member_by', 'member_cx', 'member_dw', 'member_ev',
  'member_fu', 'member_gt', 'member_hs', 'member_ir', 'member_jq',
  'member_kp', 'member_lo', 'member_mn', 'member_nm', 'member_ol',
  'member_pk', 'member_qj', 'member_ri', 'member_sh', 'member_tg',
  'member_uf', 'member_ve', 'member_wd', 'member_xc', 'member_yb',
];
const SORTED = [...USERNAMES].sort();

describe('Users (e2e)', () => {
  const ctx = useTestApp();
  const http = () => request(ctx.app.getHttpServer());
  let hash: string;

  beforeAll(async () => {
    // One cheap hash for every seeded user; the list never reads it.
    hash = await bcrypt.hash('not-used-for-login', 4);
  });

  /** Inserts the 25 users in reverse order, so insert order ≠ A–Z order. */
  async function seedUsers(): Promise<void> {
    const users = ctx.app.get(UsersService);
    for (const username of [...USERNAMES].reverse()) {
      await users.create(username, hash);
    }
  }

  async function getPage(query: string): Promise<UsersPage> {
    const res = await http().get(`/users${query}`).expect(200);
    expectNoPasswordHash(res);
    return res.body as UsersPage;
  }

  /** Follows nextCursor until it is null; returns every page. */
  async function getAllPages(limit: number): Promise<UsersPage[]> {
    const pages: UsersPage[] = [];
    let cursor: string | null = null;
    do {
      const query = `?limit=${limit}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
      const page = await getPage(query);
      pages.push(page);
      cursor = page.nextCursor;
    } while (cursor && pages.length < 100);
    return pages;
  }

  it('FR-5 / NFR-8 / NFR-9 / NFR-10: 25 users in pages of 10 come back once each, A–Z, last nextCursor null', async () => {
    await seedUsers();

    const pages = await getAllPages(10);

    expect(pages.map((page) => page.items.length)).toEqual([10, 10, 5]);
    expect(pages.map((page) => page.nextCursor === null)).toEqual([false, false, true]);
    const usernames = pages.flatMap((page) => page.items.map((user) => user.username));
    expect(new Set(usernames).size).toBe(25);
    expect(usernames).toEqual(SORTED);
  });

  it('FR-5: without ?limit the list returns 20 users and a cursor for the rest', async () => {
    await seedUsers();

    const first = await getPage('');
    expect(first.items.map((user) => user.username)).toEqual(SORTED.slice(0, 20));
    expect(first.nextCursor).not.toBeNull();

    const second = await getPage(`?cursor=${encodeURIComponent(first.nextCursor!)}`);
    expect(second.items.map((user) => user.username)).toEqual(SORTED.slice(20));
    expect(second.nextCursor).toBeNull();
  });

  it('FR-5: each item is { id, username, createdAt } only', async () => {
    await seedUsers();

    const page = await getPage('?limit=1');

    expect(Object.keys(page.items[0]).sort()).toEqual(['createdAt', 'id', 'username']);
  });

  it('NFR-9: users added between pages cause no duplicates or gaps among the originals', async () => {
    await seedUsers();
    const users = ctx.app.get(UsersService);

    const first = await getPage('?limit=10');
    // One sorts before the cursor (already passed), one after it
    await users.create('member_aaa', hash);
    await users.create('member_zzz', hash);

    const rest: string[] = [];
    let cursor = first.nextCursor;
    while (cursor) {
      const page = await getPage(`?limit=10&cursor=${encodeURIComponent(cursor)}`);
      rest.push(...page.items.map((user) => user.username));
      cursor = page.nextCursor;
    }

    const seen = [...first.items.map((user) => user.username), ...rest];
    const originals = seen.filter((name) => USERNAMES.includes(name));
    expect(originals).toEqual(SORTED); // every original exactly once, in order
    expect(rest).toContain('member_zzz'); // a later name still shows up
    expect(seen).not.toContain('member_aaa'); // an earlier name can't, by design
  });

  it('NFR-10: when exactly `limit` users are left, nextCursor is null (no empty last page)', async () => {
    await seedUsers();

    const all = await getPage('?limit=25');
    expect(all.items).toHaveLength(25);
    expect(all.nextCursor).toBeNull();

    const pages = await getAllPages(5);
    expect(pages).toHaveLength(5);
    expect(pages[4].nextCursor).toBeNull();
  });

  it('NFR-10: an empty list gives no items and nextCursor null', async () => {
    expect(await getPage('')).toEqual({ items: [], nextCursor: null });
  });

  it('NFR-8: a bad cursor gives 400 "Invalid cursor"', async () => {
    const badCursors = [
      'garbage!!',
      Buffer.from('not json').toString('base64url'),
      Buffer.from('{"name":"member_az"}').toString('base64url'),
      Buffer.from('["member_az"]').toString('base64url'),
    ];

    for (const cursor of badCursors) {
      const res = await http()
        .get(`/users?cursor=${encodeURIComponent(cursor)}`)
        .expect(400);
      expect(res.body.message).toBe('Invalid cursor');
    }

    // Longer than MAX_CURSOR_LENGTH: refused by the DTO before decoding, so
    // the message comes as a list, like every validation message.
    const tooLong = await http().get(`/users?cursor=${'a'.repeat(201)}`).expect(400);
    expect(tooLong.body.message).toEqual(['Invalid cursor']);
  });

  it('NFR-8: limit 0, 51 and abc give 400 "limit must be between 1 and 50" once; 1 and 50 are fine', async () => {
    for (const limit of ['0', '51', 'abc']) {
      const res = await http().get(`/users?limit=${limit}`).expect(400);
      expect(res.body.message).toEqual(['limit must be between 1 and 50']);
    }
    for (const limit of ['1', '50']) {
      await http().get(`/users?limit=${limit}`).expect(200);
    }
  });
});
