import { describe, expect, it } from 'vitest'
import { loginPathFor, safeNextPath } from './redirect.ts'

describe('safeNextPath', () => {
  it('keeps a normal path inside the app, with its query string', () => {
    expect(safeNextPath('/posts/new')).toBe('/posts/new')
    expect(safeNextPath('/users?limit=5')).toBe('/users?limit=5')
    expect(safeNextPath('/')).toBe('/')
  })

  it('goes to / when there is no next', () => {
    expect(safeNextPath(null)).toBe('/')
    expect(safeNextPath('')).toBe('/')
  })

  it('refuses another site written as //host or /\\host (open redirect)', () => {
    expect(safeNextPath('//evil.example')).toBe('/')
    expect(safeNextPath('//evil.example/posts')).toBe('/')
    expect(safeNextPath('/\\evil.example')).toBe('/')
  })

  it('refuses full URLs and other schemes', () => {
    expect(safeNextPath('http://evil.example')).toBe('/')
    expect(safeNextPath('https://evil.example/login')).toBe('/')
    expect(safeNextPath('http:evil.example')).toBe('/')
    expect(safeNextPath('javascript:alert(1)')).toBe('/')
    expect(safeNextPath('posts/new')).toBe('/') // not starting with /
  })

  it('refuses tabs, line breaks and spaces, which browsers drop to make //host', () => {
    expect(safeNextPath('/\t/evil.example')).toBe('/')
    expect(safeNextPath('/\n/evil.example')).toBe('/')
    expect(safeNextPath('/\r/evil.example')).toBe('/')
    expect(safeNextPath('/ /evil.example')).toBe('/')
  })
})

describe('safeNextPath: no way back to sign-in or register (would loop)', () => {
  it('goes to / for /login and /register, with sub-paths, query strings or a hash', () => {
    const signInPages = [
      '/login',
      '/login/',
      '/login/extra',
      '/login?next=%2Fposts%2Fnew',
      '/login#top',
      '/register',
      '/register/',
      '/register?next=/users',
      '/Login', // React Router matches paths case-insensitively
      '/REGISTER?next=/x',
    ]
    for (const next of signInPages) {
      expect(safeNextPath(next)).toBe('/')
    }
  })

  it('keeps paths that only look similar', () => {
    expect(safeNextPath('/logins')).toBe('/logins')
    expect(safeNextPath('/registered-users')).toBe('/registered-users')
    expect(safeNextPath('/users/login')).toBe('/users/login')
  })
})

describe('loginPathFor', () => {
  it('puts the current path, encoded, in ?next=', () => {
    expect(loginPathFor('/posts/new?draft=1')).toBe('/login?next=%2Fposts%2Fnew%3Fdraft%3D1')
  })
})
