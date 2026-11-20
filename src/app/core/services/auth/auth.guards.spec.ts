import { TestBed } from '@angular/core/testing'
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router'
import { authGuard, guestGuard } from './auth.guards'
import { AuthService } from './auth.service'

describe('auth guards', () => {
  let loggedIn: boolean

  beforeEach(() => {
    loggedIn = false
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isLoggedIn: () => loggedIn } },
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

      expect(run(authGuard, '/produtos')).toBe(true)
    })

    it('sends a logged-out user to /login, remembering the requested page', () => {
      const result = run(authGuard, '/produtos')

      expect(result).toBeInstanceOf(UrlTree)
      expect(serialize(result)).toBe('/login?returnUrl=%2Fprodutos')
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
})
