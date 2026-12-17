// Ant Design Form rules. They use the same limits and messages as the
// backend DTOs, so the form catches mistakes before sending. The backend
// still checks everything; these rules are only for a quicker message.
import type { FormRule } from 'antd'

export const USERNAME_MESSAGE = 'Username must be 3–30 letters, numbers or underscores'
export const PASSWORD_MESSAGE = 'Password must be 8–72 characters (max 72 bytes)'

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/
const PASSWORD_MIN_LENGTH = 8
const PASSWORD_MAX_LENGTH = 72
// bcrypt, the backend's password hashing, ignores anything after 72 bytes.
const PASSWORD_MAX_BYTES = 72

/**
 * Counts characters the way the backend does (class-validator's @Length):
 * an emoji made of two UTF-16 units counts once, and so does an emoji
 * variation selector. Plain `text.length` would count both of them twice.
 */
function countCharacters(text: string): number {
  const surrogatePairs = text.match(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g) ?? []
  // \uFE0F and \uFE0E are the emoji and text variation selectors (same regex as validator.js).
  const variationSelectors = text.match(/[^\uFE0F\uFE0E][\uFE0F\uFE0E]/g) ?? []
  return text.length - surrogatePairs.length - variationSelectors.length
}

function countUtf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length
}

export function isValidUsername(value: unknown): boolean {
  if (typeof value !== 'string') {
    return false
  }
  // The backend trims and lowercases before checking, so "  Ravi " is fine.
  const normalised = value.trim().toLowerCase()
  return USERNAME_PATTERN.test(normalised)
}

export function isValidPassword(value: unknown): boolean {
  if (typeof value !== 'string') {
    return false
  }
  const length = countCharacters(value)
  if (length < PASSWORD_MIN_LENGTH || length > PASSWORD_MAX_LENGTH) {
    return false
  }
  return countUtf8Bytes(value) <= PASSWORD_MAX_BYTES
}

// One rule per field, so a field never shows two messages at once.
// (Empty fields fail these checks too, with the same message as the backend.)

export const registerUsernameRules: FormRule[] = [
  {
    validator: async (_rule, value) => {
      if (!isValidUsername(value)) {
        throw new Error(USERNAME_MESSAGE)
      }
    },
  },
]

export const registerPasswordRules: FormRule[] = [
  {
    validator: async (_rule, value) => {
      if (!isValidPassword(value)) {
        throw new Error(PASSWORD_MESSAGE)
      }
    },
  },
]

// Sign-in only needs both fields filled in, like the backend's LoginDto.
// whitespace: true treats "   " as empty, because the backend trims it.

export const loginUsernameRules: FormRule[] = [
  { required: true, whitespace: true, message: 'Username is required' },
]

export const loginPasswordRules: FormRule[] = [
  { required: true, message: 'Password is required' },
]
