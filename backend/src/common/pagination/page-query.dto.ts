import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, ValidateBy } from 'class-validator';

export const MAX_PAGE_LIMIT = 50;

// The longest real cursor (posts: { createdAt, id }) is about 100 characters
// once encoded, so 200 leaves room while refusing huge strings before they
// are decoded.
export const MAX_CURSOR_LENGTH = 200;
const LIMIT_MESSAGE = `limit must be between 1 and ${MAX_PAGE_LIMIT}`;

/**
 * Query values arrive as strings. Turn "20" into 20, but leave anything
 * else as it is for isPageLimit to reject: Number() alone would accept
 * '1e1', '0x10' or ' 5 '.
 */
function toNumberIfDigits({ value }: { value: unknown }): unknown {
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    return Number(value);
  }
  return value;
}

/** A whole number from 1 to MAX_PAGE_LIMIT. */
function isPageLimit(value: unknown): boolean {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return false;
  }
  return value >= 1 && value <= MAX_PAGE_LIMIT;
}

/**
 * ?cursor and ?limit for every cursor-paginated list. No default limit here:
 * each list sets its own (10 for posts, 20 for users and tags).
 */
export class PageQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(MAX_CURSOR_LENGTH, { message: 'Invalid cursor' })
  cursor?: string;

  // One combined check instead of @IsInt + @Min + @Max, so a bad limit
  // always gives exactly one message.
  @IsOptional()
  @Transform(toNumberIfDigits)
  @ValidateBy({
    name: 'isPageLimit',
    validator: {
      validate: isPageLimit,
      defaultMessage: () => LIMIT_MESSAGE,
    },
  })
  limit?: number;
}
