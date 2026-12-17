// Shapes of the data the backend sends. Keep in step with the backend DTOs.

export type User = {
  id: string
  username: string
  createdAt: string // ISO date, e.g. "2026-12-16T06:20:16.790Z"
}

/** What POST /auth/register and POST /auth/login return. */
export type AuthResponse = {
  accessToken: string
  user: User
}

/**
 * One page of a cursor-paginated list. Send `nextCursor` back as `?cursor=`
 * to get the next page; it is null on the last page.
 */
export type Page<T> = {
  items: T[]
  nextCursor: string | null
}
