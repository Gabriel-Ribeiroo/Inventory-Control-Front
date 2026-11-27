import { HttpErrorResponse } from '@angular/common/http'

/** User-facing message for a failed API call, using the ErrorResponse body from the back-end when there is one. */
export function apiErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Não foi possível conectar ao servidor. Tente novamente.'
    if (err.status === 403) return 'Você não tem permissão para esta ação.'
    if (typeof err.error?.message === 'string') return err.error.message
  }
  return 'Ocorreu um erro inesperado. Tente novamente.'
}

/** True when the API refused the request with 409 Conflict (e.g. a duplicated name or barcode). */
export function isConflict(err: unknown): boolean {
  return err instanceof HttpErrorResponse && err.status === 409
}
