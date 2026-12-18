import { describe, expect, it } from 'vitest'
import LoadMore from './LoadMore.tsx'

// LoadMore has no hooks, so it can be called like a plain function: it
// returns what React would render.
function fetchNextPage() {
  return undefined
}

describe('LoadMore', () => {
  it('NFR-10: renders nothing when there is no next page', () => {
    const output = LoadMore({ hasNextPage: false, isFetchingNextPage: false, fetchNextPage })
    expect(output).toBeNull()
  })

  it('NFR-8: renders the Load more button when there is a next page', () => {
    const output = LoadMore({ hasNextPage: true, isFetchingNextPage: false, fetchNextPage })
    expect(output).not.toBeNull()
  })
})
