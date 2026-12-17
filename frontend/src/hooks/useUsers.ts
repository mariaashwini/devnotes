import { listUsers } from '../api/users.api.ts'
import { useCursorList } from './useCursorList.ts'

/** The user list, loaded page by page with Load more (FR-5). */
export const useUsers = () => useCursorList(['users'], listUsers)
