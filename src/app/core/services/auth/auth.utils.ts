import { AuthUser, LoginResponse, Session } from './auth.models'

export const SESSION_STORAGE_KEY = 'inventory-control.session'

/** Builds the session kept by AuthService from the login response. */
export function createSession(res: LoginResponse): Session {
  return { token: res.token, expiresAt: res.expiresAt, user: decodeUser(res.token) }
}

export function isExpired(session: Session, now = Date.now()): boolean {
  return new Date(session.expiresAt).getTime() <= now
}

/**
 * Reads the user from the JWT payload claims (see JwtGenerator on the back-end).
 * Only for display: the signature is not checked here, the back-end checks it on every request.
 */
export function decodeUser(token: string): AuthUser {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0))
  const claims = JSON.parse(new TextDecoder().decode(bytes))

  return { id: claims.sub, name: claims.name, email: claims.email, role: claims.role }
}

/** The saved session, or null when there is none, it expired or it cannot be read. */
export function readStoredSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as Session
    return isExpired(session) ? null : session
  } catch {
    return null
  }
}

export function storeSession(session: Session): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Storage unavailable (private mode, blocked): the session lasts until the page reloads
  }
}

export function clearStoredSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Nothing to clean up
  }
}
