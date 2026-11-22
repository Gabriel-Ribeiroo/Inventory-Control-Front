import { HttpErrorResponse } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms'
import { RouterLink } from '@angular/router'
import { apiErrorMessage } from '@/app/core/http-error'
import { RegisteredUser, UsersService } from '@/app/core/services/users/users.service'
import { Icon } from '@/app/shared/icon/icon'
import { WarehouseIllustration } from '@/app/shared/illustrations/warehouse-illustration'

/** Same format the back-end's EmailValidator accepts (the domain needs at least one dot). */
const EMAIL_PATTERN = /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, Icon, WarehouseIllustration],
  templateUrl: './register.html',
})
export class Register {
  private readonly users = inject(UsersService)

  // Limits mirror the back-end's UserValidator and PasswordValidator
  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      name: ['', [Validators.required, trimmedLength(3, 50)]],
      email: [
        '',
        [Validators.required, Validators.maxLength(320), Validators.pattern(EMAIL_PATTERN)],
      ],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  )

  protected readonly loading = signal(false)
  protected readonly error = signal<string | null>(null)
  /** The last user created, shown in the success message. */
  protected readonly created = signal<RegisteredUser | null>(null)

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched()
      return
    }

    this.loading.set(true)
    this.error.set(null)
    this.created.set(null)

    const { name, email, password } = this.form.getRawValue()

    this.users.register({ name: name.trim(), email: email.trim(), password }).subscribe({
      next: (user) => {
        this.loading.set(false)
        this.created.set(user)
        // Ready for the next one: admins often register several people in a row
        this.form.reset()
      },
      error: (err: unknown) => {
        this.loading.set(false)
        this.error.set(errorMessage(err))
      },
    })
  }
}

function trimmedLength(min: number, max: number) {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const length = control.value.trim().length
    return length === 0 || (length >= min && length <= max) ? null : { trimmedLength: true }
  }
}

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const { password, confirmPassword } = group.value as { password: string; confirmPassword: string }
  return !confirmPassword || password === confirmPassword ? null : { passwordsMismatch: true }
}

/** A 400 lists each validation error; anything else uses the shared API message. */
function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse && err.status === 400) {
    const errors = err.error?.errors
    if (Array.isArray(errors) && errors.length > 0) return errors.join(' ')
  }
  return apiErrorMessage(err)
}
