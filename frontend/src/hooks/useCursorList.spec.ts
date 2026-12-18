import { describe, expect, it } from 'vitest'
import { getNextCursor } from './useCursorList.ts'

describe('getNextCursor', () => {
  it('NFR-10: returns undefined (no next page) when nextCursor is null', () => {
    expect(getNextCursor({ items: ['last'], nextCursor: null })).toBeUndefined()
  })

  it('NFR-8: returns the cursor when there is a next page', () => {
    expect(getNextCursor({ items: ['a'], nextCursor: 'eyJ1c2VybmFtZSI6ImEifQ' })).toBe(
      'eyJ1c2VybmFtZSI6ImEifQ',
    )
  })
})
