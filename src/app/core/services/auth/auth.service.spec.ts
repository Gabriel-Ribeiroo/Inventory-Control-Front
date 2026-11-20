import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { provideRouter, Router } from '@angular/router'
import { API_URL } from '@/app/core/config'
import { AuthService } from './auth.service'
import { ADMIN_CLAIMS, fakeJwt, inOneHour } from './auth.testing'
import { SESSION_STORAGE_KEY as STORAGE_KEY } from './auth.utils'

describe('AuthService', () => {
  beforeEach(() => {
    localStorage.clear()
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    })
  })

  afterEach(() => TestBed.inject(HttpTestingController).verify())

  function storeSession(expiresAt: string) {
    const session = {
      token: fakeJwt(ADMIN_CLAIMS),
      expiresAt,
      user: { ...ADMIN_CLAIMS, id: 'user-1' },
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  }

  it('starts logged out when nothing is stored', () => {
    const auth = TestBed.inject(AuthService)

    expect(auth.isLoggedIn()).toBe(false)
    expect(auth.token()).toBeNull()
    expect(auth.user()).toBeNull()
  })

  it('logs in, reads the user from the token and keeps the session', () => {
    const auth = TestBed.inject(AuthService)
    const http = TestBed.inject(HttpTestingController)
    const token = fakeJwt(ADMIN_CLAIMS)

    auth.login('admin@inventory.local', 'secret').subscribe()

    const req = http.expectOne(`${API_URL}/api/users/login`)
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual({ email: 'admin@inventory.local', password: 'secret' })
    req.flush({ token, expiresAt: inOneHour() })

    expect(auth.isLoggedIn()).toBe(true)
    expect(auth.token()).toBe(token)
    // The name has accents, so this also checks the UTF-8 decoding of the payload
    expect(auth.user()).toEqual({
      id: 'user-1',
      email: 'admin@inventory.local',
      name: 'João da Silva',
      role: 'Admin',
    })
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).token).toBe(token)
  })

  it('stays logged out when the API rejects the credentials', () => {
    const auth = TestBed.inject(AuthService)
    const http = TestBed.inject(HttpTestingController)
    let failed = false

    auth.login('admin@inventory.local', 'wrong').subscribe({ error: () => (failed = true) })
    http
      .expectOne(`${API_URL}/api/users/login`)
      .flush({ message: 'E-mail ou senha inválidos.' }, { status: 401, statusText: 'Unauthorized' })

    expect(failed).toBe(true)
    expect(auth.isLoggedIn()).toBe(false)
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('restores a valid session saved before a page reload', () => {
    storeSession(inOneHour())

    const auth = TestBed.inject(AuthService)

    expect(auth.isLoggedIn()).toBe(true)
    expect(auth.user()?.name).toBe('João da Silva')
  })

  it('ignores a stored session that already expired', () => {
    storeSession('2000-01-01T00:00:00Z')

    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false)
  })

  it('ignores a corrupted stored session', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')

    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false)
  })

  it('logs out by clearing the session and replacing the URL with /login', () => {
    storeSession(inOneHour())
    const auth = TestBed.inject(AuthService)
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true)

    auth.logout()

    expect(auth.isLoggedIn()).toBe(false)
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(navigate).toHaveBeenCalledWith('/login', { replaceUrl: true })
  })
})
