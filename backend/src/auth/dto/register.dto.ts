import { Transform } from 'class-transformer';
import { Length, Matches, ValidateBy, length } from 'class-validator';

/** Trims and lowercases a string; leaves anything else for the validators. */
export function normaliseUsername({ value }: { value: unknown }): unknown {
  if (typeof value === 'string') {
    return value.trim().toLowerCase();
  }
  return value;
}

/** bcrypt ignores everything after the first 72 bytes of a password. */
export const BCRYPT_MAX_BYTES = 72;
const PASSWORD_MESSAGE = 'Password must be 8–72 characters (max 72 bytes)';

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 72;

/**
 * Checks the UTF-8 byte size of a password that already passes @Length
 * (e.g. 72 × "é" is 72 characters but 144 bytes; 40 emoji are 160 bytes).
 * A password that fails @Length is skipped here, so a bad password always
 * gives exactly one message.
 */
function isWithinUtf8Bytes(value: unknown, maxBytes: number): boolean {
  if (typeof value !== 'string') {
    return true; // @Length reports it
  }
  // length() is the function @Length uses, so characters are counted the
  // same way (an emoji counts once, although value.length counts it twice).
  if (!length(value, PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH)) {
    return true; // @Length reports it
  }
  return Buffer.byteLength(value, 'utf8') <= maxBytes;
}

const MaxUtf8Bytes = (maxBytes: number) =>
  ValidateBy({
    name: 'maxUtf8Bytes',
    validator: {
      validate: (value: unknown) => isWithinUtf8Bytes(value, maxBytes),
      defaultMessage: () => PASSWORD_MESSAGE,
    },
  });

// One message per field: Matches and Length both fail on non-strings, and
// MaxUtf8Bytes only fails where Length passes.
export class RegisterDto {
  @Transform(normaliseUsername)
  @Matches(/^[a-z0-9_]{3,30}$/, {
    message: 'Username must be 3–30 letters, numbers or underscores',
  })
  username: string;

  @Length(PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, { message: PASSWORD_MESSAGE })
  @MaxUtf8Bytes(BCRYPT_MAX_BYTES)
  password: string;
}
