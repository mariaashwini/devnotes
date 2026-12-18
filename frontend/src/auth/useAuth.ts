import { createContext, useContext } from 'react'
import type { AuthResponse, User } from '../api/types.ts'

export type AuthContextValue = {
  /** The signed-in user, or null for a visitor. */
  user: User | null
  /** Call after a successful register or login. */
  signIn: (response: AuthResponse) => void
  signOut: () => void
}

// The provider lives in AuthContext.tsx; this file only holds the context
// and the hook that reads it.
export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('useAuth() must be used inside <AuthProvider>')
  }
  return value
}
