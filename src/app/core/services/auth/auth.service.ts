import { HttpClient } from '@angular/common/http'
import { computed, inject, Injectable, signal } from '@angular/core'
import { Router } from '@angular/router'
import { Observable, tap } from 'rxjs'
import { API_URL } from '@/app/core/config'
import { LoginResponse, Session } from './auth.models'
import {
  clearStoredSession,
  createSession,
  isExpired,
  readStoredSession,
  storeSession,
} from './auth.utils'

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
    return this.http.post<LoginResponse>(`${API_URL}/api/users/login`, { email, password }).pipe(
      tap((res) => {
        const session = createSession(res)
        this.session.set(session)
        storeSession(session)
      }),
    )
  }

  logout(): void {
    this.session.set(null)
    clearStoredSession()
    // replaceUrl: going "back" after logging out must not reopen a protected page
    this.router.navigateByUrl('/login', { replaceUrl: true })
  }
}
