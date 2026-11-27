import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter, Router, withComponentInputBinding } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { API_URL } from '@/app/core/config'
import { Category, Product } from '@/app/core/models'
import { AuthService } from '@/app/core/services/auth/auth.service'
import { Products } from './products'

const categories: Category[] = [
  { id: 'c-1', name: 'Ferramentas', description: null, isActive: true },
  { id: 'c-2', name: 'Descontinuados', description: null, isActive: false },
]

const products: Product[] = Array.from({ length: 12 }, (_, i) => ({
  id: `p-${i + 1}`,
  name: `Produto ${String(i + 1).padStart(2, '0')}`,
  barcode: `78900000000${String(i + 1).padStart(2, '0')}`,
  price: 10,
  minimumStock: 5,
  currentStock: i === 0 ? 0 : 10,
  categoryId: 'c-1',
  isActive: true,
}))

describe('Products', () => {
  async function setup(role: 'Admin' | 'Operator' = 'Admin', url = '/products') {
    await TestBed.configureTestingModule({
      imports: [Products],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'products', component: Products }], withComponentInputBinding()),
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
      http.expectOne(`${API_URL}/api/products`).flush({ products })
      http.expectOne(`${API_URL}/api/categories`).flush({ categories })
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
    const choose = (value: string) => {
      const select = element.querySelector<HTMLSelectElement>(
        'select[formControlName="categoryId"]',
      )!
      select.value = value
      select.dispatchEvent(new Event('change'))
    }
    const submit = () => {
      element.querySelector('form')!.dispatchEvent(new Event('submit'))
      TestBed.tick()
    }
    const fillValidForm = () => {
      type('input[formControlName="name"]', '  Martelo de unha  ')
      type('input[formControlName="barcode"]', '7891234567895')
      type('input[formControlName="price"]', '39.9')
      type('input[formControlName="minimumStock"]', '3')
      choose('c-1')
    }

    return { fixture, http, element, respond, rows, button, type, choose, submit, fillValidForm }
  }

  afterEach(() => TestBed.inject(HttpTestingController).verify())

  it('loads products and categories from the API and paginates them', async () => {
    const { element, respond, rows, fixture } = await setup()
    await respond()

    expect(rows()).toHaveLength(10)
    expect(rows()[0]).toContain('Produto 01')
    expect(rows()[0]).toContain('Ferramentas')
    expect(rows()[0]).toContain('Sem estoque')
    expect(element.textContent).toContain('Mostrando 1–10 de 12')

    element.querySelector<HTMLButtonElement>('[aria-label="Próxima página"]')!.click()
    TestBed.tick()

    expect(rows()).toHaveLength(2)
    expect(rows()[1]).toContain('Produto 12')
  })

  it('filters by the search box', async () => {
    const { element, respond, rows, fixture } = await setup()
    await respond()

    const input = element.querySelector<HTMLInputElement>('input[type="search"]')!
    input.value = 'produto 07'
    input.dispatchEvent(new Event('input'))
    await fixture.whenStable()

    expect(TestBed.inject(Router).url).toBe('/products?search=produto%2007')

    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toContain('Produto 07')
  })

  it('sends the status and category from the URL to the API', async () => {
    const { http, fixture, rows } = await setup('Admin', '/products?status=inactive&category=c-1')

    const req = http.expectOne(
      (r) => r.url === `${API_URL}/api/products` && r.params.get('isActive') === 'false',
    )
    expect(req.request.params.get('categoryId')).toBe('c-1')
    req.flush({ products: [{ ...products[1], isActive: false }] })
    http.expectOne(`${API_URL}/api/categories`).flush({ categories })
    await fixture.whenStable()

    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toContain('Inativo')
  })

  it('writes the chosen filter to the URL', async () => {
    const { element, http, respond, fixture } = await setup()
    await respond()

    const button = [...element.querySelectorAll<HTMLButtonElement>('[role="group"] button')].find(
      (b) => b.textContent!.includes('Inativos'),
    )!
    button.click()
    await fixture.whenStable()

    expect(TestBed.inject(Router).url).toBe('/products?status=inactive')
    const req = http.expectOne((r) => r.params.get('isActive') === 'false')
    req.flush({ products: [] })
  })

  it('shows the error with a retry when the API fails', async () => {
    const { element, http, fixture } = await setup()
    http
      .expectOne(`${API_URL}/api/products`)
      .flush(null, { status: 500, statusText: 'Server Error' })
    http.expectOne(`${API_URL}/api/categories`)
    await fixture.whenStable()

    expect(element.textContent).toContain('Não foi possível carregar os produtos')
  })

  it('lets an admin deactivate a product', async () => {
    const { element, http, respond, rows } = await setup('Admin')
    await respond()

    const button = [...element.querySelectorAll<HTMLButtonElement>('tbody button')].find((b) =>
      b.textContent!.includes('Desativar'),
    )!
    button.click()
    TestBed.tick()

    const req = http.expectOne(`${API_URL}/api/products/p-1/deactivate`)
    expect(req.request.method).toBe('PATCH')
    req.flush(null, { status: 204, statusText: 'No Content' })
    TestBed.tick()

    expect(rows()[0]).toContain('Inativo')
  })

  it('hides the actions column from operators', async () => {
    const { element, respond } = await setup('Operator')
    await respond()

    expect(element.querySelector('thead')!.textContent).not.toContain('Ações')
    expect(element.querySelector('tbody button')).toBeNull()
  })

  it('lets an admin create a product', async () => {
    const { element, http, respond, button, submit, fillValidForm } = await setup('Admin')
    await respond()

    button('Novo produto')!.click()
    TestBed.tick()
    fillValidForm()
    submit()

    const req = http.expectOne(`${API_URL}/api/products`)
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual({
      name: 'Martelo de unha',
      barcode: '7891234567895',
      price: 39.9,
      minimumStock: 3,
      categoryId: 'c-1',
    })
    req.flush({
      product: { ...req.request.body, id: 'p-99', currentStock: 0, isActive: true },
    })
    TestBed.tick()

    expect(element.querySelector('form')).toBeNull()
    expect(element.textContent).toContain('Produto Martelo de unha cadastrado com sucesso.')
    expect(element.textContent).toContain('Mostrando 1–10 de 13')
  })

  it('only offers active categories', async () => {
    const { element, respond, button } = await setup('Admin')
    await respond()

    button('Novo produto')!.click()
    TestBed.tick()

    const options = [
      ...element.querySelectorAll('select[formControlName="categoryId"] option'),
    ].map((o) => o.textContent!.trim())
    expect(options).toContain('Ferramentas')
    expect(options).not.toContain('Descontinuados')
  })

  it('does not submit an invalid form and shows the back-end messages', async () => {
    const { element, respond, button, type, submit } = await setup('Admin')
    await respond()

    button('Novo produto')!.click()
    TestBed.tick()
    type('input[formControlName="name"]', 'ab')
    type('input[formControlName="barcode"]', '7891234567890')
    type('input[formControlName="price"]', '1.005')
    type('input[formControlName="minimumStock"]', '-1')
    submit()

    const text = element.textContent!
    expect(text).toContain('O nome deve ter entre 3 e 100 caracteres.')
    expect(text).toContain('Dígito verificador inválido.')
    expect(text).toContain('O preço deve ter no máximo 2 casas decimais.')
    expect(text).toContain('O estoque mínimo não pode ser negativo.')
    expect(text).toContain('Selecione uma categoria.')
  })

  it('shows the API error inside the form', async () => {
    const { element, http, respond, button, submit, fillValidForm } = await setup('Admin')
    await respond()

    button('Novo produto')!.click()
    TestBed.tick()
    fillValidForm()
    submit()

    http
      .expectOne(`${API_URL}/api/products`)
      .flush(
        { message: 'A categoria informada não existe.' },
        { status: 400, statusText: 'Bad Request' },
      )
    TestBed.tick()

    expect(element.querySelector('form')).not.toBeNull()
    expect(element.querySelector('form [role="alert"]')!.textContent).toContain(
      'A categoria informada não existe.',
    )
  })

  it('flags the barcode field when the product already exists', async () => {
    const { element, http, respond, button, submit, fillValidForm } = await setup('Admin')
    await respond()

    button('Novo produto')!.click()
    TestBed.tick()
    fillValidForm()
    submit()

    http
      .expectOne(`${API_URL}/api/products`)
      .flush(
        { message: 'Já existe um produto com este código de barras.' },
        { status: 409, statusText: 'Conflict' },
      )
    TestBed.tick()

    const barcodeField = element.querySelector('input[formControlName="barcode"]')!.closest('label')!
    expect(element.querySelector('form')).not.toBeNull()
    expect(element.querySelector('form [role="alert"]')).toBeNull()
    expect(barcodeField.textContent).toContain('Já existe um produto com este código de barras.')
  })

  it('hides the create button from operators', async () => {
    const { respond, button } = await setup('Operator')
    await respond()

    expect(button('Novo produto')).toBeUndefined()
  })
})
