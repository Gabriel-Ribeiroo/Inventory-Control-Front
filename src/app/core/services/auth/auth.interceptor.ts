import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http'
import { inject } from '@angular/core'
import { catchError, throwError } from 'rxjs'
import { AuthService } from './auth.service'

/** Sends the JWT on every request and logs out when the API rejects it. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService)
  const token = auth.token()

  const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req

  return next(authReq).pipe(
    catchError((err: unknown) => {
      // Only an authenticated request means the token expired or is invalid.
      // A 401 without a token is a failed login, which the login page handles itself.
      if (token && err instanceof HttpErrorResponse && err.status === 401) auth.logout()
      return throwError(() => err)
    }),
  )
}
