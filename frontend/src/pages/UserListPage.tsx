import type { ReactNode } from 'react'
import { Alert, Card, Empty, Flex, Skeleton, Typography } from 'antd'
import type { User } from '../api/types.ts'
import LoadMore from '../components/LoadMore.tsx'
import { useUsers } from '../hooks/useUsers.ts'
import { formatDate } from '../utils/date.ts'

function UserRow({ user }: { user: User }) {
  return (
    <Card size="small">
      <Flex justify="space-between" align="center" gap="middle">
        <Typography.Text strong>{user.username}</Typography.Text>
        <Typography.Text type="secondary">Joined {formatDate(user.createdAt)}</Typography.Text>
      </Flex>
    </Card>
  )
}

/** FR-5: everyone can see the users, A–Z, 20 at a time with Load more. */
export default function UserListPage() {
  const { data, error, isPending, hasNextPage, isFetchingNextPage, fetchNextPage } = useUsers()

  // React Query keeps each loaded page separately; the list shows them as one.
  const users: User[] = []
  if (data) {
    for (const page of data.pages) {
      users.push(...page.items)
    }
  }

  let content: ReactNode
  if (isPending) {
    content = <Skeleton active />
  } else if (!data) {
    // The first page failed to load; the Alert above says so.
    content = null
  } else if (users.length === 0) {
    content = <Empty description="No users yet" />
  } else {
    content = (
      <>
        <Flex vertical gap="small">
          {users.map((user) => (
            <UserRow key={user.id} user={user} />
          ))}
        </Flex>
        <LoadMore
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={fetchNextPage}
        />
      </>
    )
  }

  return (
    <>
      <Typography.Title level={2}>Users</Typography.Title>
      {/* Also shown if a later page fails; the users already loaded stay visible. */}
      {error && (
        <Alert
          type="error"
          showIcon
          title="Could not load users. Please try again."
          style={{ marginBottom: 16 }}
        />
      )}
      {content}
    </>
  )
}
