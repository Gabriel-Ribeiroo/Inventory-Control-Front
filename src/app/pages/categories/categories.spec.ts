import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter, Router, withComponentInputBinding } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { API_URL } from '@/app/core/config'
import { Category, Product } from '@/app/core/models'
import { AuthService } from '@/app/core/services/auth/auth.service'
import { Categories } from './categories'

const categories: Category[] = Array.from({ length: 12 }, (_, i) => ({
  id: `c-${i + 1}`,
  name: `Categoria ${String(i + 1).padStart(2, '0')}`,
  description: i === 0 ? 'Ferramentas manuais' : null,
  isActive: true,
}))

const products: Product[] = [
  {
    id: 'p-1',
    name: 'Martelo',
    barcode: '7890000000001',
    price: 10,
    minimumStock: 5,
    currentStock: 10,
    categoryId: 'c-1',
    isActive: true,
  },
]

describe('Categories', () => {
  async function setup(role: 'Admin' | 'Operator' = 'Admin', url = '/categories') {
    await TestBed.configureTestingModule({
      imports: [Categories],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'categories', component: Categories }], withComponentInputBinding()),
        { provide: AuthService, useValue: { user: signal({ role }) } },
      ],
    }).compileComponents()

    // Routed for real, so query params reach the component as inputs like in the app
    const harness = await RouterTestingHarness.create()
    await harness.navigateByUrl(url)
    const fixture = harness.fixture
    const http = TestBed.inject(HttpTestingController)
    const element = fixture.nativeElement as HTMLElement

    const respond = async () => {
      http.expectOne(`${API_URL}/api/categories`).flush({ categories })
      http.expectOne(`${API_URL}/api/products`).flush({ products })
      await fixture.whenStable()
    }
    const rows = () =>
      [...element.querySelectorAll('tbody tr')].map((tr) => tr.textContent!.replace(/\s+/g, ' '))
    const button = (text: string) =>
      [...element.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
        b.textContent!.includes(text),
      )
    const type = (selector: string, value: string) => {
      const input = element.querySelector<HTMLInputElement>(selector)!
      input.value = value
      input.dispatchEvent(new Event('input'))
    }

    return { fixture, http, element, respond, rows, button, type }
  }

  afterEach(() => TestBed.inject(HttpTestingController).verify())

  it('loads categories with their product counts and paginates them', async () => {
    const { element, respond, rows } = await setup()
    await respond()

    expect(rows()).toHaveLength(10)
    expect(rows()[0]).toContain('Categoria 01')
    expect(rows()[0]).toContain('Ferramentas manuais')
    expect(rows()[0]).toContain('1 produto')
    expect(rows()[1]).toContain('Nenhum produto')
    expect(element.textContent).toContain('Mostrando 1–10 de 12')

    element.querySelector<HTMLButtonElement>('[aria-label="Próxima página"]')!.click()
    TestBed.tick()

    expect(rows()).toHaveLength(2)
  })

  it('filters by the search box', async () => {
    const { fixture, respond, rows, type } = await setup()
    await respond()

    type('input[type="search"]', 'categoria 07')
    await fixture.whenStable()

    expect(TestBed.inject(Router).url).toBe('/categories?search=categoria%2007')
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toContain('Categoria 07')
  })

  it('reads the filters from the URL', async () => {
    const { respond, rows } = await setup('Admin', '/categories?search=categoria%2001&status=active')
    await respond()

    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toContain('Categoria 01')
  })

  it('shows the error with a retry when the API fails', async () => {
    const { element, http, fixture } = await setup()
    http
      .expectOne(`${API_URL}/api/categories`)
      .flush(null, { status: 500, statusText: 'Server Error' })
    http.expectOne(`${API_URL}/api/products`)
    await fixture.whenStable()

    expect(element.textContent).toContain('Não foi possível carregar as categorias')
  })

  it('lets an admin deactivate a category', async () => {
    const { element, http, respond, rows } = await setup('Admin')
    await respond()

    const toggle = [...element.querySelectorAll<HTMLButtonElement>('tbody button')].find((b) =>
      b.textContent!.includes('Desativar'),
    )!
    toggle.click()
    TestBed.tick()

    const req = http.expectOne(`${API_URL}/api/categories/c-1/deactivate`)
    expect(req.request.method).toBe('PATCH')
    req.flush(null, { status: 204, statusText: 'No Content' })
    TestBed.tick()

    expect(rows()[0]).toContain('Inativa')
  })

  it('rolls the toggle back when the API refuses', async () => {
    const { element, http, respond, rows } = await setup('Admin')
    await respond()

    element.querySelector<HTMLButtonElement>('tbody button')!.click()
    TestBed.tick()
    http
      .expectOne(`${API_URL}/api/categories/c-1/deactivate`)
      .flush(null, { status: 403, statusText: 'Forbidden' })
    TestBed.tick()

    expect(rows()[0]).toContain('Ativa')
    expect(element.textContent).toContain('Você não tem permissão para esta ação.')
  })

  it('lets an admin create a category', async () => {
    const { element, http, respond, button, type } = await setup('Admin')
    await respond()

    button('Nova categoria')!.click()
    TestBed.tick()
    type('input[formControlName="name"]', '  Elétrica  ')
    type('input[formControlName="description"]', '')
    element.querySelector('form')!.dispatchEvent(new Event('submit'))
    TestBed.tick()

    const req = http.expectOne(`${API_URL}/api/categories`)
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual({ name: 'Elétrica', description: null })
    req.flush({ category: { id: 'c-99', name: 'Elétrica', description: null, isActive: true } })
    TestBed.tick()

    expect(element.querySelector('form')).toBeNull()
    expect(element.textContent).toContain('Categoria Elétrica criada com sucesso.')
    expect(element.textContent).toContain('Mostrando 1–10 de 13')
  })

  it('does not submit an invalid form', async () => {
    const { element, respond, button, type } = await setup('Admin')
    await respond()

    button('Nova categoria')!.click()
    TestBed.tick()
    type('input[formControlName="name"]', 'ab')
    element.querySelector('form')!.dispatchEvent(new Event('submit'))
    TestBed.tick()

    expect(element.textContent).toContain('O nome deve ter entre 3 e 50 caracteres.')
  })

  it('shows the API error inside the form', async () => {
    const { element, http, respond, button, type } = await setup('Admin')
    await respond()

    button('Nova categoria')!.click()
    TestBed.tick()
    type('input[formControlName="name"]', 'Elétrica')
    element.querySelector('form')!.dispatchEvent(new Event('submit'))
    TestBed.tick()

    http
      .expectOne(`${API_URL}/api/categories`)
      .flush(
        { message: 'Dados inválidos.' },
        { status: 400, statusText: 'Bad Request' },
      )
    TestBed.tick()

    expect(element.querySelector('form')).not.toBeNull()
    expect(element.querySelector('form [role="alert"]')!.textContent).toContain('Dados inválidos.')
  })

  it('flags the name field when the category already exists', async () => {
    const { element, http, respond, button, type } = await setup('Admin')
    await respond()

    button('Nova categoria')!.click()
    TestBed.tick()
    type('input[formControlName="name"]', 'Elétrica')
    element.querySelector('form')!.dispatchEvent(new Event('submit'))
    TestBed.tick()

    http
      .expectOne(`${API_URL}/api/categories`)
      .flush(
        { message: 'Já existe uma categoria com este nome.' },
        { status: 409, statusText: 'Conflict' },
      )
    TestBed.tick()

    const nameField = element.querySelector('input[formControlName="name"]')!.closest('label')!
    expect(element.querySelector('form')).not.toBeNull()
    expect(element.querySelector('form [role="alert"]')).toBeNull()
    expect(nameField.textContent).toContain('Já existe uma categoria com este nome.')
  })

  it('hides the create button and actions column from operators', async () => {
    const { element, respond, button } = await setup('Operator')
    await respond()

    expect(button('Nova categoria')).toBeUndefined()
    expect(element.querySelector('thead')!.textContent).not.toContain('Ações')
    expect(element.querySelector('tbody button')).toBeNull()
  })
})
