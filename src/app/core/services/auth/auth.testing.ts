/** Builds an unsigned JWT with the same claims as the back-end's JwtGenerator. Test helper only. */
export function fakeJwt(claims: Record<string, unknown>): string {
  const encode = (value: object) => {
    const bytes = new TextEncoder().encode(JSON.stringify(value))
    return btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
  }
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.signature`
}

export const ADMIN_CLAIMS = {
  sub: 'user-1',
  email: 'admin@inventory.local',
  name: 'João da Silva',
  role: 'Admin',
}

/** An expiration one hour from now. */
export function inOneHour(): string {
  return new Date(Date.now() + 60 * 60 * 1000).toISOString()
}
