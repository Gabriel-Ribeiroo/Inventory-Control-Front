import { inject } from '@angular/core'
import { CanActivateFn, Router } from '@angular/router'
import { AuthService } from './auth.service'

/** Only lets logged-in users through; everyone else goes to /login and comes back afterwards. */
export const authGuard: CanActivateFn = (_route, state) => {
  if (inject(AuthService).isLoggedIn()) return true

  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
}

/**
 * Only lets admins through; anyone else goes to the dashboard.
 * Use it after authGuard, which handles logged-out users. Only hides the page: the API checks the role itself.
 */
export const adminGuard: CanActivateFn = () => {
  if (inject(AuthService).user()?.role === 'Admin') return true
  return inject(Router).createUrlTree(['/dashboard'])
}

/** Only lets logged-out users through, so a logged-in user cannot reach the login page. */
export const guestGuard: CanActivateFn = () => {
  if (!inject(AuthService).isLoggedIn()) return true

  return inject(Router).createUrlTree(['/dashboard'])
}
