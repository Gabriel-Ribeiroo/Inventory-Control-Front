import { HttpErrorResponse } from '@angular/common/http'
import { TestBed } from '@angular/core/testing'
import { provideRouter, Router } from '@angular/router'
import { Subject } from 'rxjs'
import { AuthService } from '@/app/core/services/auth/auth.service'
import { Login } from './login'

describe('Login', () => {
  let response: Subject<unknown>
  const login = vi.fn()

  beforeEach(() => {
    response = new Subject()
    login.mockReset().mockReturnValue(response)
  })

  async function render(returnUrl?: string) {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), { provide: AuthService, useValue: { login } }],
    }).compileComponents()

    const fixture = TestBed.createComponent(Login)
    if (returnUrl !== undefined) fixture.componentRef.setInput('returnUrl', returnUrl)
    await fixture.whenStable()

    const element = fixture.nativeElement as HTMLElement
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true)

    const type = (name: string, value: string) => {
      const input = element.querySelector<HTMLInputElement>(`input[formcontrolname=${name}]`)!
      input.value = value
      input.dispatchEvent(new Event('input'))
    }
    const submit = async () => {
      element.querySelector<HTMLButtonElement>('button[type=submit]')!.click()
      await fixture.whenStable()
    }
    const text = () => element.textContent!.replace(/\s+/g, ' ')
    const settle = () => fixture.whenStable()

    return { element, navigate, type, submit, text, settle }
  }

  it('shows the validation messages and does not call the API with an empty form', async () => {
    const page = await render()

    await page.submit()

    expect(page.text()).toContain('Informe o seu e-mail.')
    expect(page.text()).toContain('Informe a sua senha.')
    expect(login).not.toHaveBeenCalled()
  })

  it('rejects an invalid e-mail', async () => {
    const page = await render()

    page.type('email', 'nao-e-email')
    page.type('password', 'secret')
    await page.submit()

    expect(page.text()).toContain('Informe um e-mail válido.')
    expect(login).not.toHaveBeenCalled()
  })

  it('disables the button while logging in and then goes to the dashboard', async () => {
    const page = await render()

    page.type('email', 'admin@inventory.local')
    page.type('password', 'secret')
    await page.submit()

    expect(login).toHaveBeenCalledWith('admin@inventory.local', 'secret')
    const button = page.element.querySelector<HTMLButtonElement>('button[type=submit]')!
    expect(button.disabled).toBe(true)
    expect(button.textContent).toContain('Entrando…')

    response.next({})
    await page.settle()

    expect(page.navigate).toHaveBeenCalledWith('/dashboard', { replaceUrl: true })
  })

  it('goes back to the page the guard interrupted', async () => {
    const page = await render('/products')

    page.type('email', 'admin@inventory.local')
    page.type('password', 'secret')
    await page.submit()
    response.next({})

    expect(page.navigate).toHaveBeenCalledWith('/products', { replaceUrl: true })
  })

  it('ignores a returnUrl that points to another site', async () => {
    const page = await render('//evil.example.com')

    page.type('email', 'admin@inventory.local')
    page.type('password', 'secret')
    await page.submit()
    response.next({})

    expect(page.navigate).toHaveBeenCalledWith('/dashboard', { replaceUrl: true })
  })

  it.each([
    [401, null, 'E-mail ou senha inválidos.'],
    [0, null, 'Não foi possível conectar ao servidor.'],
    [400, { message: 'Mensagem do back-end.' }, 'Mensagem do back-end.'],
    [500, null, 'Ocorreu um erro inesperado.'],
  ])(
    'shows the error for status %i and enables the button again',
    async (status, error, message) => {
      const page = await render()

      page.type('email', 'admin@inventory.local')
      page.type('password', 'secret')
      await page.submit()
      response.error(new HttpErrorResponse({ status, error }))
      await page.settle()

      expect(page.element.querySelector('[role=alert]')?.textContent).toContain(message)
      expect(page.element.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(
        false,
      )
      expect(page.navigate).not.toHaveBeenCalled()
    },
  )
})
