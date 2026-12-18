import { BadRequestException } from '@nestjs/common';
import { MoreThan, type Repository } from 'typeorm';
import { decodeCursor, encodeCursor } from '../common/pagination/cursor.js';
import type { User } from './user.entity.js';
import { UsersService } from './users.service.js';

const createdAt = new Date('2026-12-16T10:00:00.000Z');
const user = (username: string) =>
  ({ id: `id-${username}`, username, createdAt, passwordHash: 'not-for-output' }) as User;

function setup(rows: User[]) {
  const repo = { find: vi.fn(async () => rows) };
  const service = new UsersService(repo as unknown as Repository<User>);
  return { service, repo };
}

describe('UsersService.list', () => {
  it('FR-5: first page sorts by username A–Z and fetches 20 + 1 rows by default', async () => {
    const { service, repo } = setup([]);

    await service.list(undefined);

    expect(repo.find).toHaveBeenCalledWith({
      where: {},
      order: { username: 'ASC' },
      take: 21,
    });
  });

  it('NFR-9: a cursor continues after its username, and nextCursor points at the last item', async () => {
    const { service, repo } = setup([user('carol'), user('dave'), user('erin')]);

    const page = await service.list(encodeCursor({ username: 'bob' }), 2);

    expect(repo.find).toHaveBeenCalledWith({
      where: { username: MoreThan('bob') },
      order: { username: 'ASC' },
      take: 3,
    });
    expect(page.items).toEqual([
      { id: 'id-carol', username: 'carol', createdAt },
      { id: 'id-dave', username: 'dave', createdAt },
    ]);
    expect(decodeCursor(page.nextCursor!, (_value): _value is object => true)).toEqual({
      username: 'dave',
    });
  });

  it('NFR-10: the last page has nextCursor null', async () => {
    const { service } = setup([user('carol')]);

    const page = await service.list(undefined, 2);

    expect(page.nextCursor).toBeNull();
  });

  it('NFR-8: a cursor without a string username gives 400 before any query', async () => {
    const { service, repo } = setup([]);

    for (const cursor of ['garbage!', encodeCursor({ name: 'bob' }), encodeCursor(['bob'])]) {
      await expect(service.list(cursor)).rejects.toThrow(BadRequestException);
    }
    expect(repo.find).not.toHaveBeenCalled();
  });
});
