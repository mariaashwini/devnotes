import { describe, expect, it } from 'vitest'
import { isValidPassword, isValidUsername } from './validation.ts'

/** UTF-8 size, to show each test password is what its name says. */
function bytes(text: string): number {
  return new TextEncoder().encode(text).length
}

describe('isValidPassword (same rule as the backend RegisterDto)', () => {
  it('FR-1: 8 to 72 characters are allowed; 7 and 73 are not', () => {
    expect(isValidPassword('a'.repeat(7))).toBe(false)
    expect(isValidPassword('a'.repeat(8))).toBe(true)
    expect(isValidPassword('a'.repeat(72))).toBe(true)
    expect(isValidPassword('a'.repeat(73))).toBe(false)
  })

  it('NFR-1: at most 72 bytes in UTF-8, even when there are 72 characters or fewer', () => {
    const exactly72Bytes = 'é'.repeat(36)
    const over72Bytes = 'é'.repeat(37)
    const manyBytes = 'é'.repeat(72)
    expect(bytes(exactly72Bytes)).toBe(72)
    expect(bytes(over72Bytes)).toBe(74)
    expect(bytes(manyBytes)).toBe(144)

    expect(isValidPassword(exactly72Bytes)).toBe(true)
    expect(isValidPassword(over72Bytes)).toBe(false)
    expect(isValidPassword(manyBytes)).toBe(false)
  })

  it('NFR-1: 40 emoji (40 characters, 160 bytes) are rejected; 18 emoji (72 bytes) are fine', () => {
    const fortyEmoji = '😀'.repeat(40)
    const eighteenEmoji = '😀'.repeat(18)
    expect(bytes(fortyEmoji)).toBe(160)
    expect(bytes(eighteenEmoji)).toBe(72)

    expect(isValidPassword(fortyEmoji)).toBe(false)
    expect(isValidPassword(eighteenEmoji)).toBe(true)
  })

  it('FR-1: an emoji counts as one character, like the backend counts it', () => {
    // 4 emoji are 8 UTF-16 units (text.length 8) but only 4 characters
    const fourEmoji = '😀'.repeat(4)
    expect(fourEmoji).toHaveLength(8)
    expect(isValidPassword(fourEmoji)).toBe(false)

    // "❤️" is a heart plus a variation selector: one character
    const fourHearts = '❤️'.repeat(4)
    const eightHearts = '❤️'.repeat(8)
    expect(eightHearts).toHaveLength(16)
    expect(isValidPassword(fourHearts)).toBe(false)
    expect(isValidPassword(eightHearts)).toBe(true)
  })

  it('FR-1: an empty field or a value that is not text is rejected', () => {
    expect(isValidPassword('')).toBe(false)
    expect(isValidPassword(undefined)).toBe(false)
    expect(isValidPassword(12345678)).toBe(false)
  })
})

describe('isValidUsername (same rule as the backend RegisterDto)', () => {
  it('FR-1: 3 to 30 letters, numbers or underscores; 2 and 31 are not allowed', () => {
    expect(isValidUsername('ab')).toBe(false)
    expect(isValidUsername('abc')).toBe(true)
    expect(isValidUsername('a'.repeat(30))).toBe(true)
    expect(isValidUsername('a'.repeat(31))).toBe(false)
    expect(isValidUsername('ravi_01')).toBe(true)
  })

  it('FR-1: checked after trimming and lowercasing, as the backend does', () => {
    expect(isValidUsername('  Ravi  ')).toBe(true)
    expect(isValidUsername('RAVI')).toBe(true)
  })

  it('FR-1: spaces inside and other symbols are rejected', () => {
    expect(isValidUsername('ra vi')).toBe(false)
    expect(isValidUsername('ravi!')).toBe(false)
    expect(isValidUsername('ravi-01')).toBe(false)
    expect(isValidUsername(undefined)).toBe(false)
  })
})
