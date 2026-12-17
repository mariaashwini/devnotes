import { Button, Flex } from 'antd'

type LoadMoreProps = {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  fetchNextPage: () => unknown
}

/**
 * The Load more button under every paginated list (NFR-8). Pass it the
 * matching values from a useInfiniteQuery result.
 */
export default function LoadMore({ hasNextPage, isFetchingNextPage, fetchNextPage }: LoadMoreProps) {
  // NFR-10: nothing more to load, so no button.
  if (!hasNextPage) {
    return null
  }

  return (
    <Flex justify="center" style={{ marginTop: 16 }}>
      <Button onClick={() => fetchNextPage()} loading={isFetchingNextPage}>
        Load more
      </Button>
    </Flex>
  )
}
