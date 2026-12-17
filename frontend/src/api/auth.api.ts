import { api } from './client.ts'
import type { AuthResponse, User } from './types.ts'

export function register(username: string, password: string): Promise<AuthResponse> {
  return api.post<AuthResponse>('/auth/register', { username, password })
}

export function login(username: string, password: string): Promise<AuthResponse> {
  return api.post<AuthResponse>('/auth/login', { username, password })
}

/**
 * The signed-in user, checked by the server. Used on page load, where a 401
 * should just sign the user out, not send them to the sign-in page.
 */
export function me(): Promise<User> {
  return api.get<User>('/auth/me', { redirectOn401: false })
}
