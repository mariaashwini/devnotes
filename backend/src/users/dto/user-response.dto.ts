import type { User } from '../user.entity.js';

/** The public shape of a user. Never includes the password hash. */
export class UserResponseDto {
  id: string;
  username: string;
  createdAt: Date;

  // Takes a user with or without the hash; the hash is never copied.
  static fromEntity(user: Omit<User, 'passwordHash'>): UserResponseDto {
    const dto = new UserResponseDto();
    dto.id = user.id;
    dto.username = user.username;
    dto.createdAt = user.createdAt;
    return dto;
  }
}
