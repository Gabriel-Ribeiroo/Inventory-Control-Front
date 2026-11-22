import { HttpErrorResponse } from '@angular/common/http'
import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { Subject } from 'rxjs'
import { UsersService } from '@/app/core/services/users/users.service'
import { Register } from './register'

describe('Register', () => {
  let response: Subject<unknown>
  const register = vi.fn()

  beforeEach(() => {
    response = new Subject()
    register.mockReset().mockReturnValue(response)
  })

  async function render() {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([]), { provide: UsersService, useValue: { register } }],
    }).compileComponents()

    const fixture = TestBed.createComponent(Register)
    await fixture.whenStable()

    const element = fixture.nativeElement as HTMLElement
    const input = (name: string) =>
      element.querySelector<HTMLInputElement>(`input[formcontrolname=${name}]`)!
    const type = (name: string, value: string) => {
      input(name).value = value
      input(name).dispatchEvent(new Event('input'))
    }
    const fill = (password = 'senha-forte', confirmPassword = password) => {
      type('name', '  Maria Souza ')
      type('email', 'maria@inventory.local')
      type('password', password)
      type('confirmPassword', confirmPassword)
    }
    const button = () => element.querySelector<HTMLButtonElement>('button[type=submit]')!
    const submit = async () => {
      button().click()
      await fixture.whenStable()
    }
    const text = () => element.textContent!.replace(/\s+/g, ' ')
    const settle = () => fixture.whenStable()

    return { element, input, type, fill, button, submit, text, settle }
  }

  it('shows the validation messages and does not call the API with an empty form', async () => {
    const page = await render()

    await page.submit()

    expect(page.text()).toContain('Informe o nome.')
    expect(page.text()).toContain('Informe o e-mail.')
    expect(page.text()).toContain('Informe a senha.')
    expect(page.text()).toContain('Confirme a senha.')
    expect(register).not.toHaveBeenCalled()
  })

  it('applies the same limits as the back-end', async () => {
    const page = await render()

    page.type('name', ' Jo ')
    page.type('email', 'maria@localhost')
    page.type('password', 'curta')
    page.type('confirmPassword', 'curta')
    await page.submit()

    expect(page.text()).toContain('O nome deve ter entre 3 e 50 caracteres.')
    expect(page.text()).toContain('Informe um e-mail válido.')
    expect(page.text()).toContain('A senha deve ter entre 8 e 128 caracteres.')
    expect(register).not.toHaveBeenCalled()
  })

  it('requires the passwords to match', async () => {
    const page = await render()

    page.fill('senha-forte', 'outra-senha')
    await page.submit()

    expect(page.text()).toContain('As senhas não conferem.')
    expect(register).not.toHaveBeenCalled()
  })

  it('registers the user, shows who was created and clears the form', async () => {
    const page = await render()

    page.fill()
    await page.submit()

    expect(register).toHaveBeenCalledWith({
      name: 'Maria Souza',
      email: 'maria@inventory.local',
      password: 'senha-forte',
    })
    expect(page.button().disabled).toBe(true)
    expect(page.button().textContent).toContain('Cadastrando…')

    response.next({
      id: 'user-2',
      name: 'Maria Souza',
      email: 'maria@inventory.local',
      isActive: true,
    })
    await page.settle()

    expect(page.element.querySelector('[role=status]')?.textContent).toContain('Maria Souza')
    expect(page.input('email').value).toBe('')
    expect(page.button().disabled).toBe(false)
    // A reset form is untouched, so no "required" messages show up
    expect(page.text()).not.toContain('Informe o nome.')
  })

  it.each([
    [409, { message: 'Este e-mail já está em uso.' }, 'Este e-mail já está em uso.'],
    [
      400,
      { message: 'Um ou mais erros de validação.', errors: ['O e-mail informado é inválido.'] },
      'O e-mail informado é inválido.',
    ],
    [403, null, 'Você não tem permissão para esta ação.'],
    [0, null, 'Não foi possível conectar ao servidor.'],
    [500, null, 'Ocorreu um erro inesperado.'],
  ])('shows the error for status %i and keeps the form', async (status, error, message) => {
    const page = await render()

    page.fill()
    await page.submit()
    response.error(new HttpErrorResponse({ status, error }))
    await page.settle()

    expect(page.element.querySelector('[role=alert]')?.textContent).toContain(message)
    expect(page.input('email').value).toBe('maria@inventory.local')
    expect(page.button().disabled).toBe(false)
  })
})
