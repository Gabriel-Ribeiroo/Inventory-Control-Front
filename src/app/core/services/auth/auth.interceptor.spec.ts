import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { authInterceptor } from './auth.interceptor'
import { AuthService } from './auth.service'

describe('authInterceptor', () => {
  const token = signal<string | null>(null)
  const logout = vi.fn()

  beforeEach(() => {
    token.set(null)
    logout.mockReset()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { token, logout } },
      ],
    })
  })

  afterEach(() => TestBed.inject(HttpTestingController).verify())

  function get(onError = () => {}) {
    TestBed.inject(HttpClient).get('/api/products').subscribe({ error: onError })
    return TestBed.inject(HttpTestingController).expectOne('/api/products')
  }

  it('sends the token as a Bearer header', () => {
    token.set('abc.def.ghi')

    const req = get()

    expect(req.request.headers.get('Authorization')).toBe('Bearer abc.def.ghi')
    req.flush([])
  })

  it('sends no Authorization header when logged out', () => {
    const req = get()

    expect(req.request.headers.has('Authorization')).toBe(false)
    req.flush([])
  })

  it('logs out when the API rejects the token', () => {
    token.set('expired.token.here')
    const onError = vi.fn()

    get(onError).flush(null, { status: 401, statusText: 'Unauthorized' })

    expect(logout).toHaveBeenCalledOnce()
    // The error still reaches the caller
    expect(onError).toHaveBeenCalledOnce()
  })

  it('does not log out on a 401 without a token (a failed login)', () => {
    get().flush(null, { status: 401, statusText: 'Unauthorized' })

    expect(logout).not.toHaveBeenCalled()
  })

  it('does not log out on other errors', () => {
    token.set('abc.def.ghi')

    get().flush(null, { status: 403, statusText: 'Forbidden' })

    expect(logout).not.toHaveBeenCalled()
  })
})
