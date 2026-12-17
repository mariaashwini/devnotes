import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { buildPage, decodeCursor } from '../common/pagination/cursor.js';
import type { Page } from '../common/pagination/page.type.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { User } from './user.entity.js';

/** FR-5: the user list shows 20 users at a time unless ?limit says otherwise. */
export const DEFAULT_USERS_LIMIT = 20;

/** The user list's cursor: the username of the last item on the page. */
type UsersCursor = { username: string };

/** True if a decoded cursor looks like { username: "..." }. */
function isUsersCursor(value: unknown): value is UsersCursor {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  if (Array.isArray(value)) {
    return false;
  }
  const username = (value as { username?: unknown }).username;
  return typeof username === 'string';
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  /**
   * FR-5, NFR-8: users A–Z, one page at a time. Usernames are unique, so
   * "username > the last one seen" alone gives no duplicates or gaps.
   */
  async list(
    cursor: string | undefined,
    limit: number = DEFAULT_USERS_LIMIT,
  ): Promise<Page<UserResponseDto>> {
    const after = cursor ? decodeCursor(cursor, isUsersCursor) : undefined;

    const rows = await this.users.find({
      where: after ? { username: MoreThan(after.username) } : {},
      order: { username: 'ASC' },
      take: limit + 1, // one extra row tells buildPage whether there's a next page
    });

    const page = buildPage(rows, limit, (user) => ({ username: user.username }));
    return {
      items: page.items.map((user) => UserResponseDto.fromEntity(user)),
      nextCursor: page.nextCursor,
    };
  }

  /**
   * Inserts a user. The username must already be normalised (trimmed,
   * lowercase). A taken username makes the unique index throw a
   * QueryFailedError with code ER_DUP_ENTRY; callers decide what that means.
   */
  async create(
    username: string,
    passwordHash: string,
  ): Promise<Omit<User, 'passwordHash'>> {
    const saved = await this.users.save(
      this.users.create({ username, passwordHash }),
    );
    // save() hands back the object we built, hash included. Copy only the
    // public fields, so the hash can't travel any further by accident.
    return {
      id: saved.id,
      username: saved.username,
      createdAt: saved.createdAt,
    };
  }

  findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  /**
   * For login only: password_hash is select: false, so it has to be
   * asked for explicitly here.
   */
  findByUsernameWithHash(username: string): Promise<User | null> {
    return this.users.findOne({
      where: { username },
      select: { id: true, username: true, passwordHash: true, createdAt: true },
    });
  }
}
