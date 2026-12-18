import { api } from './client.ts'
import type { Page, User } from './types.ts'

/** FR-5: usernames A–Z, one page at a time. Leave out `cursor` for the first page. */
export function listUsers(cursor?: string): Promise<Page<User>> {
  let path = '/users'
  if (cursor) {
    // The cursor is base64url text, but encode it anyway so it is always safe in a URL.
    path = `/users?cursor=${encodeURIComponent(cursor)}`
  }
  return api.get<Page<User>>(path)
}
