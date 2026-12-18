// Reads and writes the signed-in session in localStorage.
// Both the API client (to send the token) and AuthContext (to show who is
// signed in) need it, so it lives here instead of inside either of them.

import type { User } from '../api/types.ts'

const TOKEN_KEY = 'devnotes.token'
const USER_KEY = 'devnotes.user'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser(): User | null {
  const saved = localStorage.getItem(USER_KEY)
  if (!saved) {
    return null
  }
  try {
    return JSON.parse(saved) as User
  } catch {
    // Someone edited localStorage by hand; treat it as signed out.
    return null
  }
}

export function saveSession(token: string, user: User): void {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function saveUser(user: User): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}
