import { Session } from './auth.models'
import { ADMIN_CLAIMS, fakeJwt, inOneHour } from './auth.testing'
import {
  clearStoredSession,
  createSession,
  decodeUser,
  isExpired,
  readStoredSession,
  SESSION_STORAGE_KEY,
  storeSession,
} from './auth.utils'

describe('auth utils', () => {
  beforeEach(() => localStorage.clear())

  describe('decodeUser', () => {
    it('reads the user from the JWT claims, including accented names', () => {
      expect(decodeUser(fakeJwt(ADMIN_CLAIMS))).toEqual({
        id: 'user-1',
        email: 'admin@inventory.local',
        name: 'João da Silva',
        role: 'Admin',
      })
    })
  })

  describe('isExpired', () => {
    const now = Date.parse('2026-11-20T12:00:00Z')
    const at = (expiresAt: string) => ({ expiresAt }) as Session

    it('is false before the expiration', () => {
      expect(isExpired(at('2026-11-20T12:00:01Z'), now)).toBe(false)
    })

    it('is true at or after the expiration', () => {
      expect(isExpired(at('2026-11-20T12:00:00Z'), now)).toBe(true)
      expect(isExpired(at('2026-11-20T11:00:00Z'), now)).toBe(true)
    })
  })

  describe('stored session', () => {
    it('stores, reads back and clears a session', () => {
      const session = createSession({ token: fakeJwt(ADMIN_CLAIMS), expiresAt: inOneHour() })

      storeSession(session)
      expect(readStoredSession()).toEqual(session)

      clearStoredSession()
      expect(readStoredSession()).toBeNull()
    })

    it('ignores an expired session', () => {
      const session = createSession({
        token: fakeJwt(ADMIN_CLAIMS),
        expiresAt: '2000-01-01T00:00:00Z',
      })

      storeSession(session)

      expect(readStoredSession()).toBeNull()
    })

    it('ignores a corrupted session', () => {
      localStorage.setItem(SESSION_STORAGE_KEY, '{not json')

      expect(readStoredSession()).toBeNull()
    })
  })
})
