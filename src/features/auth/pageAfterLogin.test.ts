import { describe, expect, it } from 'vitest'
import { pageAfterLogin } from '@/features/auth/pageAfterLogin'

// COD-150 (Sprint 2 review finding 18): the page that opens after logging in.

describe('page after log-in', () => {
  it('is the home page when the student did not come from another page', () => {
    expect(pageAfterLogin(null)).toBe('/')
    expect(pageAfterLogin('')).toBe('/')
  })

  it('is the protected page the student wanted to open', () => {
    expect(pageAfterLogin('/events/5')).toBe('/events/5')
    expect(pageAfterLogin('/clubs?page=2')).toBe('/clubs?page=2')
    expect(pageAfterLogin('/account')).toBe('/account')
  })

  it('is never another site', () => {
    expect(pageAfterLogin('https://example.com')).toBe('/')
    expect(pageAfterLogin('//example.com')).toBe('/')
  })

  it('is never a guest page', () => {
    expect(pageAfterLogin('/login?next=/login')).toBe('/')
    expect(pageAfterLogin('/signup')).toBe('/')
    expect(pageAfterLogin('/verify?email=a')).toBe('/')
  })
})
