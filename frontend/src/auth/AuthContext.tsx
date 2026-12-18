import { useEffect, useState, type ReactNode } from 'react'
import { me } from '../api/auth.api.ts'
import { ApiError } from '../api/client.ts'
import type { AuthResponse, User } from '../api/types.ts'
import {
  clearSession,
  getStoredToken,
  getStoredUser,
  saveSession,
  saveUser,
} from './session.ts'
import { AuthContext } from './useAuth.ts'

/**
 * Keeps the signed-in user. The token and user are saved in localStorage,
 * so a page refresh keeps the user signed in.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // Start from what was saved, so the header is right on the first render.
  const [user, setUser] = useState<User | null>(getStoredUser)

  function signIn(response: AuthResponse) {
    saveSession(response.accessToken, response.user)
    setUser(response.user)
  }

  function signOut() {
    clearSession()
    setUser(null)
  }

  // On page load: if a token is saved, ask the server whether it is still
  // valid. An expired token signs the user out.
  useEffect(() => {
    const token = getStoredToken()
    if (!token) {
      return
    }

    me()
      .then((freshUser) => {
        saveUser(freshUser)
        setUser(freshUser)
      })
      .catch((error: unknown) => {
        // Only sign out if this token is still the saved one; the user may
        // have signed in again while the check was running.
        const isUnauthorized = error instanceof ApiError && error.status === 401
        if (isUnauthorized && getStoredToken() === token) {
          clearSession()
          setUser(null)
        }
        // Any other error (server down, network): keep the session; the
        // next request will find out whether the token still works.
      })
  }, [])

  return (
    <AuthContext.Provider value={{ user, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}
