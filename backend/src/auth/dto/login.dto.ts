import { Transform } from 'class-transformer';
import { length, MinLength, ValidateBy } from 'class-validator';
import { normaliseUsername } from './register.dto.js';

// Caps that keep oversized input away from the database query and bcrypt.
// They are far above any real value (usernames are at most 30 characters,
// bcrypt reads at most 72 bytes), so no real user ever hits them.
const MAX_LOGIN_USERNAME_LENGTH = 100;
const MAX_LOGIN_PASSWORD_LENGTH = 200;

/** True unless the value is a string longer than max characters. */
function isShortEnough(value: unknown, max: number): boolean {
  if (typeof value !== 'string') {
    return true; // @MinLength reports it
  }
  // length() counts characters the same way as @Length and @MinLength.
  return length(value, 0, max);
}

/**
 * Like @MaxLength, but skips values that aren't strings, so a missing field
 * gives only "... is required", never "... is too long" as well.
 */
const MaxLengthIfString = (max: number, message: string) =>
  ValidateBy({
    name: 'maxLengthIfString',
    validator: {
      validate: (value: unknown) => isShortEnough(value, max),
      defaultMessage: () => message,
    },
  });

// Login only checks that both fields are present (and not huge). Applying the
// register rules here would add nothing: a username that breaks them simply
// doesn't exist, and gets the same 401 as any other unknown username.
export class LoginDto {
  @Transform(normaliseUsername)
  @MinLength(1, { message: 'Username is required' })
  @MaxLengthIfString(MAX_LOGIN_USERNAME_LENGTH, 'Username is too long')
  username: string;

  @MinLength(1, { message: 'Password is required' })
  @MaxLengthIfString(MAX_LOGIN_PASSWORD_LENGTH, 'Password is too long')
  password: string;
}
