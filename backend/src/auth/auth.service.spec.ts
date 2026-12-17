import { ConflictException, UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { QueryFailedError } from 'typeorm';
import type { User } from '../users/user.entity.js';
import type { UsersService } from '../users/users.service.js';
import { AuthService, BCRYPT_COST, DUMMY_HASH } from './auth.service.js';

const createdAt = new Date('2026-12-16T10:00:00.000Z');

function setup() {
  const users = {
    create: vi.fn(async (username: string, _hash: string) => ({
      id: 'user-1',
      username,
      createdAt,
    }) as User),
    findByUsernameWithHash: vi.fn(async (_username: string): Promise<User | null> => null),
    findById: vi.fn(),
  };
  const jwt = { signAsync: vi.fn(async () => 'signed-token') };
  const service = new AuthService(
    users as unknown as UsersService,
    jwt as unknown as JwtService,
  );
  return { service, users, jwt };
}

/** Awaits a promise that should reject, and returns what it rejected with. */
const rejectionOf = (promise: Promise<unknown>) =>
  promise.then(
    () => {
      throw new Error('expected the promise to reject');
    },
    (error: unknown) => error,
  );

describe('AuthService', () => {
  afterEach(() => vi.restoreAllMocks());

  it('FR-1: register with a taken username gives 409 "Username already taken"', async () => {
    const { service, users } = setup();
    users.create.mockRejectedValueOnce(
      new QueryFailedError('INSERT INTO `users` …', [], {
        code: 'ER_DUP_ENTRY',
      } as unknown as Error),
    );

    const error = await rejectionOf(service.register('ravi', 'password123'));

    expect(error).toBeInstanceOf(ConflictException);
    expect((error as ConflictException).getStatus()).toBe(409);
    expect((error as ConflictException).message).toBe('Username already taken');
  });

  it('FR-1: register returns { accessToken, user } with no password hash', async () => {
    const { service, jwt } = setup();

    const result = await service.register('ravi', 'password123');

    expect(result).toEqual({
      accessToken: 'signed-token',
      user: { id: 'user-1', username: 'ravi', createdAt },
    });
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 'user-1', username: 'ravi' });
  });

  it('FR-2: an unknown user and a wrong password give the same 401 message', async () => {
    const { service, users } = setup();
    const compare = vi.spyOn(bcrypt, 'compare');

    // Unknown username: bcrypt still runs (against the dummy hash)
    users.findByUsernameWithHash.mockResolvedValueOnce(null);
    const unknownUser = await rejectionOf(service.login('nobody', 'password123'));
    expect(compare).toHaveBeenCalledTimes(1);

    // Known username, wrong password
    users.findByUsernameWithHash.mockResolvedValueOnce({
      id: 'user-1',
      username: 'ravi',
      passwordHash: await bcrypt.hash('the-right-password', 4),
      createdAt,
    });
    const wrongPassword = await rejectionOf(service.login('ravi', 'password123'));
    expect(compare).toHaveBeenCalledTimes(2);

    for (const error of [unknownUser, wrongPassword]) {
      expect(error).toBeInstanceOf(UnauthorizedException);
      expect((error as UnauthorizedException).getStatus()).toBe(401);
      expect((error as UnauthorizedException).getResponse()).toEqual(
        (unknownUser as UnauthorizedException).getResponse(),
      );
      expect((error as UnauthorizedException).message).toBe(
        'Invalid username or password',
      );
    }
  });

  it('FR-2: login with the right password returns { accessToken, user } with no password hash', async () => {
    const { service, users } = setup();
    users.findByUsernameWithHash.mockResolvedValueOnce({
      id: 'user-1',
      username: 'ravi',
      passwordHash: await bcrypt.hash('password123', 4),
      createdAt,
    });

    const result = await service.login('ravi', 'password123');

    expect(result).toEqual({
      accessToken: 'signed-token',
      user: { id: 'user-1', username: 'ravi', createdAt },
    });
  });

  it('FR-2: DUMMY_HASH uses the same bcrypt cost as BCRYPT_COST, so an unknown user takes as long as a wrong password', () => {
    // If someone raises BCRYPT_COST but not DUMMY_HASH, unknown usernames
    // would answer faster and give away which usernames exist.
    const expectedPrefix = '$2b$' + BCRYPT_COST + '$'; // e.g. "$2b$12$"
    expect(DUMMY_HASH.startsWith(expectedPrefix)).toBe(true);
    expect(DUMMY_HASH).toHaveLength(60); // a complete bcrypt hash
  });

  it('NFR-1: the stored value is a bcrypt hash (cost 12), not the password', async () => {
    const { service, users } = setup();
    const password = 'password123';

    await service.register('ravi', password);

    const storedHash = users.create.mock.calls[0][1];
    expect(storedHash).not.toBe(password);
    expect(storedHash).not.toContain(password);
    expect(storedHash).toMatch(/^\$2[aby]\$12\$[./A-Za-z0-9]{53}$/);
    await expect(bcrypt.compare(password, storedHash)).resolves.toBe(true);
  });
});
