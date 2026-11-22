import { TestBed } from '@angular/core/testing'
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router'
import { adminGuard, authGuard, guestGuard } from './auth.guards'
import { AuthService } from './auth.service'

describe('auth guards', () => {
  let loggedIn: boolean
  let role: string | null

  beforeEach(() => {
    loggedIn = false
    role = null
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { isLoggedIn: () => loggedIn, user: () => (role ? { role } : null) },
        },
      ],
    })
  })

  function run(guard: typeof authGuard, url: string) {
    const state = { url } as RouterStateSnapshot
    return TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, state))
  }

  const serialize = (result: unknown) => TestBed.inject(Router).serializeUrl(result as UrlTree)

  describe('authGuard', () => {
    it('lets a logged-in user through', () => {
      loggedIn = true

      expect(run(authGuard, '/products')).toBe(true)
    })

    it('sends a logged-out user to /login, remembering the requested page', () => {
      const result = run(authGuard, '/products')

      expect(result).toBeInstanceOf(UrlTree)
      expect(serialize(result)).toBe('/login?returnUrl=%2Fproducts')
    })
  })

  describe('guestGuard', () => {
    it('lets a logged-out user see the login page', () => {
      expect(run(guestGuard, '/login')).toBe(true)
    })

    it('sends a logged-in user to the dashboard', () => {
      loggedIn = true

      const result = run(guestGuard, '/login')

      expect(result).toBeInstanceOf(UrlTree)
      expect(serialize(result)).toBe('/dashboard')
    })
  })

  describe('adminGuard', () => {
    it('lets an admin through', () => {
      role = 'Admin'
      expect(run(adminGuard, '/register')).toBe(true)
    })

    it.each(['Operator', null])('sends role %s to the dashboard', (value) => {
      role = value
      const result = run(adminGuard, '/register')
      expect(result).toBeInstanceOf(UrlTree)
      expect(serialize(result)).toBe('/dashboard')
    })
  })
})
