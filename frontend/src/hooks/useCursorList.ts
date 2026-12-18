import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query'
import type { Page } from '../api/types.ts'

/**
 * Where the next page starts: the last page's nextCursor.
 * Returning undefined tells React Query there is no next page.
 * (Exported for its unit test.)
 */
export function getNextCursor<T>(lastPage: Page<T>): string | undefined {
  if (lastPage.nextCursor === null) {
    return undefined
  }
  return lastPage.nextCursor
}

/**
 * Any cursor-paginated list (NFR-8): loads the first page, then one more
 * page each time fetchNextPage() is called (the Load more button).
 *
 * fetchPage gets no cursor for the first page, then each page's nextCursor.
 */
export function useCursorList<T>(
  queryKey: QueryKey,
  fetchPage: (cursor?: string) => Promise<Page<T>>,
) {
  return useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    // The first page is asked for without a cursor.
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage: Page<T>) => getNextCursor(lastPage),
  })
}
