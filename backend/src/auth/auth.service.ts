import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { isDuplicateEntry } from '../common/database/is-duplicate-entry.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import type { User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import type { JwtPayload } from './auth-user.type.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';

/** NFR-1: bcrypt cost factor. */
export const BCRYPT_COST = 12;

/**
 * A cost-12 hash of random bytes nobody knows. Login compares against it when
 * the username doesn't exist, so an unknown username takes as long as a wrong
 * password and the response time doesn't reveal which usernames exist.
 */
export const DUMMY_HASH =
  '$2b$12$EgTTIxz9dV4jr8WyCo4Diu6Xq9cJEwBulF1RhFF0ozQatCqFdokCy';

const INVALID_LOGIN = 'Invalid username or password';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  /** FR-1. The username arrives trimmed and lowercased by RegisterDto. */
  async register(username: string, password: string): Promise<AuthResponseDto> {
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

    let user: Omit<User, 'passwordHash'>;
    try {
      user = await this.users.create(username, passwordHash);
    } catch (error) {
      // The unique index is the real check: two requests at the same moment
      // can't both get past it.
      if (isDuplicateEntry(error)) {
        throw new ConflictException('Username already taken');
      }
      throw error;
    }
    return this.signIn(user);
  }

  /** FR-2: the same 401 for an unknown username and a wrong password. */
  async login(username: string, password: string): Promise<AuthResponseDto> {
    const user = await this.users.findByUsernameWithHash(username);

    // Always run one bcrypt comparison, whether or not the user exists,
    // so both cases take the same time (see DUMMY_HASH).
    let hashToCompare = DUMMY_HASH;
    if (user) {
      hashToCompare = user.passwordHash;
    }
    const matches = await bcrypt.compare(password, hashToCompare);
    if (!user || !matches) {
      throw new UnauthorizedException(INVALID_LOGIN);
    }
    return this.signIn(user);
  }

  /** FR-4: the signed-in user, freshly loaded. */
  async me(userId: string): Promise<UserResponseDto> {
    const user = await this.users.findById(userId);
    if (!user) {
      // A valid token for a user that no longer exists.
      throw new UnauthorizedException();
    }
    return UserResponseDto.fromEntity(user);
  }

  private async signIn(user: Omit<User, 'passwordHash'>): Promise<AuthResponseDto> {
    const payload: JwtPayload = { sub: user.id, username: user.username };
    return {
      accessToken: await this.jwt.signAsync(payload),
      user: UserResponseDto.fromEntity(user),
    };
  }
}
