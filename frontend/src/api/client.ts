import { clearSession, getStoredToken } from '../auth/session.ts'
import { loginPathFor } from '../utils/redirect.ts'

const BASE_URL = import.meta.env.VITE_API_URL

if (!BASE_URL) {
  throw new Error(
    'VITE_API_URL is not set. Copy frontend/.env.example to frontend/.env and restart the dev server.',
  )
}

/** An error response from the API: the HTTP status and its messages. */
export class ApiError extends Error {
  readonly status: number
  readonly messages: string[]

  constructor(status: number, messages: string[]) {
    super(messages.join('; ') || `Request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.messages = messages
  }
}

export type RequestOptions = {
  /**
   * Normally a 401 on a request that sent a token means the session has
   * expired, so the user is signed out and sent to the sign-in page.
   * Set this to false to handle the 401 yourself instead.
   */
  redirectOn401?: boolean
}

/** Nest sends `message` as a string, or as an array of field messages for 400s. */
function toMessages(body: unknown): string[] {
  if (body && typeof body === 'object' && 'message' in body) {
    const { message } = body as { message: unknown }
    if (Array.isArray(message)) return message.map(String)
    if (typeof message === 'string') return [message]
  }
  return []
}

/**
 * The session has expired or the token is no longer valid: sign out and go
 * to the sign-in page, which brings the user back here afterwards.
 * A full page load also resets everything React has in memory.
 */
function handleExpiredSession(): void {
  clearSession()
  const currentPath = window.location.pathname + window.location.search
  window.location.assign(loginPathFor(currentPath))
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {}
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  const token = getStoredToken()
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  const text = await response.text()
  let data: unknown
  try {
    data = text ? JSON.parse(text) : undefined
  } catch {
    data = undefined
  }

  if (!response.ok) {
    // A 401 from /auth/login means a wrong password, not an expired session:
    // the sign-in form shows that message itself, so never redirect for it.
    const isLoginRequest = path === '/auth/login'
    const wantsRedirect = options.redirectOn401 !== false
    if (response.status === 401 && token && !isLoginRequest && wantsRedirect) {
      handleExpiredSession()
    }
    throw new ApiError(response.status, toMessages(data))
  }
  return data as T
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('POST', path, body, options),
  delete: <T = void>(path: string, options?: RequestOptions) =>
    request<T>('DELETE', path, undefined, options),
}
