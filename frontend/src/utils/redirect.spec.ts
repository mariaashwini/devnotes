import { describe, expect, it } from 'vitest'
import { loginPathFor, safeNextPath } from './redirect.ts'

describe('safeNextPath', () => {
  it('FR-4: keeps a normal path inside the app, with its query string', () => {
    expect(safeNextPath('/posts/new')).toBe('/posts/new')
    expect(safeNextPath('/users?limit=5')).toBe('/users?limit=5')
    expect(safeNextPath('/')).toBe('/')
  })

  it('FR-4: goes to / when there is no next', () => {
    expect(safeNextPath(null)).toBe('/')
    expect(safeNextPath('')).toBe('/')
  })

  it('FR-4: refuses another site written as //host or /\\host (open redirect)', () => {
    expect(safeNextPath('//evil.example')).toBe('/')
    expect(safeNextPath('//evil.example/posts')).toBe('/')
    expect(safeNextPath('/\\evil.example')).toBe('/')
  })

  it('FR-4: refuses full URLs and other schemes', () => {
    expect(safeNextPath('http://evil.example')).toBe('/')
    expect(safeNextPath('https://evil.example/login')).toBe('/')
    expect(safeNextPath('http:evil.example')).toBe('/')
    expect(safeNextPath('javascript:alert(1)')).toBe('/')
    expect(safeNextPath('posts/new')).toBe('/') // not starting with /
  })

  it('FR-4: refuses tabs, line breaks and spaces, which browsers drop to make //host', () => {
    expect(safeNextPath('/\t/evil.example')).toBe('/')
    expect(safeNextPath('/\n/evil.example')).toBe('/')
    expect(safeNextPath('/\r/evil.example')).toBe('/')
    expect(safeNextPath('/ /evil.example')).toBe('/')
  })
})

describe('loginPathFor', () => {
  it('FR-4: puts the current path, encoded, in ?next=', () => {
    expect(loginPathFor('/posts/new?draft=1')).toBe('/login?next=%2Fposts%2Fnew%3Fdraft%3D1')
  })
})
