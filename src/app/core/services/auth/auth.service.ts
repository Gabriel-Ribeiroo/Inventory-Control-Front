import { HttpClient } from '@angular/common/http'
import { computed, inject, Injectable, signal } from '@angular/core'
import { Router } from '@angular/router'
import { Observable, tap } from 'rxjs'
import { API_URL } from '@/app/core/config'
import { AuthUser, LoginResponse, Session } from './auth.models'

const STORAGE_KEY = 'inventory-control.session'

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient)
  private readonly router = inject(Router)
  private readonly session = signal<Session | null>(readStoredSession())

  readonly token = computed(() => this.session()?.token ?? null)
  readonly user = computed(() => this.session()?.user ?? null)

  /** A method (not a computed) because expiration depends on the current time. */
  isLoggedIn(): boolean {
    const session = this.session()
    return session !== null && !isExpired(session)
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${API_URL}/api/users/login`, { email, password })
      .pipe(tap((res) => this.start(res)))
  }

  logout(): void {
    this.clear()
    // replaceUrl: going "back" after logging out must not reopen a protected page
    this.router.navigateByUrl('/login', { replaceUrl: true })
  }

  private start(res: LoginResponse): void {
    const session: Session = {
      token: res.token,
      expiresAt: res.expiresAt,
      user: decodeUser(res.token),
    }
    this.session.set(session)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    } catch {
      // Storage unavailable (private mode, blocked): the session lasts until the page reloads
    }
  }

  private clear(): void {
    this.session.set(null)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Nothing to clean up
    }
  }
}

function readStoredSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as Session
    return isExpired(session) ? null : session
  } catch {
    return null
  }
}

function isExpired(session: Session): boolean {
  return new Date(session.expiresAt).getTime() <= Date.now()
}

/** Reads the claims from the JWT payload. The signature is checked by the back-end, not here. */
function decodeUser(token: string): AuthUser {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0))
  const claims = JSON.parse(new TextDecoder().decode(bytes))

  return { id: claims.sub, name: claims.name, email: claims.email, role: claims.role }
}
