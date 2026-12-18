import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '../api/types.ts'
import { AuthProvider } from './AuthContext.tsx'
import { saveSession } from './session.ts'
import { useAuth, type AuthContextValue } from './useAuth.ts'

/** A small in-memory localStorage: Node has none unless started with a file. */
function createMemoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => {
      values.delete(key)
    },
    setItem: (key, value) => {
      values.set(key, String(value))
    },
  }
}

/**
 * Renders AuthProvider once (to HTML, so no browser is needed) and returns
 * what its children get from useAuth(). Effects don't run in this kind of
 * render, so no request goes to /auth/me.
 */
function renderAuth(): AuthContextValue {
  const result: { value?: AuthContextValue } = {}
  function ReadAuth() {
    result.value = useAuth()
    return null
  }
  renderToStaticMarkup(
    <AuthProvider>
      <ReadAuth />
    </AuthProvider>,
  )
  if (!result.value) {
    throw new Error('AuthProvider did not render its children')
  }
  return result.value
}

const ravi: User = { id: 'user-1', username: 'ravi', createdAt: '2026-12-16T10:00:00.000Z' }

describe('AuthProvider sign out', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage())
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('FR-3: signing out removes both devnotes.* keys and the signed-in user', () => {
    saveSession('a-token', ravi)
    const signedIn = renderAuth()
    expect(signedIn.user).toEqual(ravi)
    expect(localStorage.getItem('devnotes.token')).toBe('a-token')

    signedIn.signOut()

    expect(localStorage.getItem('devnotes.token')).toBeNull()
    expect(localStorage.getItem('devnotes.user')).toBeNull()
    expect(localStorage.length).toBe(0)
    // The next render (or a page refresh) finds no user: the header shows
    // Sign in / Register again.
    expect(renderAuth().user).toBeNull()
  })
})
