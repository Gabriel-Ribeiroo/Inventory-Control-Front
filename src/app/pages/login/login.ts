import { HttpErrorResponse } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core'
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { Router } from '@angular/router'
import { AuthService } from '@/app/core/services/auth/auth.service'
import { Icon } from '@/app/shared/icon/icon'
import { WarehouseIllustration } from '@/app/shared/illustrations/warehouse-illustration'

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, Icon, WarehouseIllustration],
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService)
  private readonly router = inject(Router)

  /** Page the user tried to open before authGuard sent them here (bound from ?returnUrl=). */
  readonly returnUrl = input<string>()

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  })

  protected readonly loading = signal(false)
  protected readonly error = signal<string | null>(null)

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched()
      return
    }

    this.loading.set(true)
    this.error.set(null)

    const { email, password } = this.form.getRawValue()

    this.auth.login(email, password).subscribe({
      next: () => {
        // replaceUrl swaps /login out of the history, so "back" does not return to it
        this.router.navigateByUrl(this.safeReturnUrl(), { replaceUrl: true })
      },
      error: (err: unknown) => {
        this.loading.set(false)
        this.error.set(errorMessage(err))
      },
    })
  }

  /** Only follows in-app paths, never another site. */
  private safeReturnUrl(): string {
    const url = this.returnUrl()
    return url && url.startsWith('/') && !url.startsWith('//') ? url : '/dashboard'
  }
}

function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Não foi possível conectar ao servidor. Tente novamente.'
    if (err.status === 401) return 'E-mail ou senha inválidos.'
    if (typeof err.error?.message === 'string') return err.error.message
  }
  return 'Ocorreu um erro inesperado. Tente novamente.'
}
