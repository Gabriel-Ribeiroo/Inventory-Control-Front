import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { provideRouter, Router, withComponentInputBinding } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { API_URL } from '@/app/core/config'
import { Product, TransactionDetails, TransactionType } from '@/app/core/models'
import { Movements } from './movements'

const products: Product[] = [
  {
    id: 'p-1',
    name: 'Martelo',
    barcode: '7891234567895',
    price: 39.9,
    minimumStock: 3,
    currentStock: 5,
    categoryId: 'c-1',
    isActive: true,
  },
  {
    id: 'p-2',
    name: 'Serrote antigo',
    barcode: '7890000000002',
    price: 20,
    minimumStock: 0,
    currentStock: 1,
    categoryId: 'c-1',
    isActive: false,
  },
]

// Newest first, like the API
const movements: TransactionDetails[] = Array.from({ length: 12 }, (_, i) => ({
  productName: i === 0 ? 'Serrote antigo' : 'Martelo',
  username: 'Maria',
  transaction: {
    id: `t-${i + 1}`,
    productId: i === 0 ? 'p-2' : 'p-1',
    userId: 'u-1',
    type: i % 3 === 0 ? TransactionType.Output : TransactionType.Input,
    quantity: i + 1,
    description: i === 1 ? 'Nota fiscal 1234' : null,
    createdAt: new Date(Date.UTC(2026, 10, 22, 12 - i)).toISOString(),
  },
}))

describe('Movements', () => {
  async function setup(url = '/movements') {
    await TestBed.configureTestingModule({
      imports: [Movements],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(
          [{ path: 'movements', component: Movements }],
          withComponentInputBinding(),
        ),
      ],
    }).compileComponents()

    const harness = await RouterTestingHarness.create()
    await harness.navigateByUrl(url)
    const fixture = harness.fixture
    const http = TestBed.inject(HttpTestingController)
    const element = fixture.nativeElement as HTMLElement

    const respond = async (list = movements, transactionsUrl = `${API_URL}/api/transactions`) => {
      http.expectOne(transactionsUrl).flush({ transactions: list })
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
      const input = element.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!
      input.value = value
      input.dispatchEvent(new Event('input'))
      TestBed.tick()
    }
    const chooseProduct = (value: string) => {
      const select = element.querySelector<HTMLSelectElement>(
        'select[formControlName="productId"]',
      )!
      select.value = value
      select.dispatchEvent(new Event('change'))
      TestBed.tick()
    }
    const submit = () => {
      element.querySelector('form')!.dispatchEvent(new Event('submit'))
      TestBed.tick()
    }
    const openForm = () => {
      button('Nova movimentação')!.click()
      TestBed.tick()
    }

    return { fixture, http, element, respond, rows, button, type, chooseProduct, submit, openForm }
  }

  afterEach(() => TestBed.inject(HttpTestingController).verify())

  it('loads the history and paginates it, newest first', async () => {
    const { element, respond, rows } = await setup()
    await respond()

    expect(rows()).toHaveLength(10)
    expect(rows()[0]).toContain('Serrote antigo')
    expect(rows()[0]).toContain('Saída')
    expect(rows()[0]).toContain('−1')
    expect(rows()[1]).toContain('Entrada')
    expect(rows()[1]).toContain('+2')
    expect(rows()[1]).toContain('Nota fiscal 1234')
    expect(element.textContent).toContain('Mostrando 1–10 de 12')
  })

  it('shows the totals of the listed movements', async () => {
    const { element, respond } = await setup()
    await respond()

    // Outputs are t-1, t-4, t-7, t-10: 1 + 4 + 7 + 10 = 22; all units: 78
    const cards = [...element.querySelectorAll('article')].map((a) => a.textContent!)
    expect(cards[0]).toContain('12')
    expect(cards[1]).toContain('56')
    expect(cards[2]).toContain('22')
  })

  it('asks the back-end for the type in the URL', async () => {
    const outputs = movements.filter((m) => m.transaction.type === TransactionType.Output)
    const { respond, rows } = await setup('/movements?type=output')
    await respond(outputs, `${API_URL}/api/transactions?type=Output`)

    expect(rows()).toHaveLength(4)
    expect(rows().every((r) => r.includes('Saída'))).toBe(true)
  })

  it('writes the type and product filters to the URL', async () => {
    const { element, http, respond, fixture, rows } = await setup()
    await respond()

    const entries = [...element.querySelectorAll<HTMLButtonElement>('[role="group"] button')].find(
      (b) => b.textContent!.includes('Entradas'),
    )!
    entries.click()
    await fixture.whenStable()
    expect(TestBed.inject(Router).url).toBe('/movements?type=input')

    // Fetches the history again filtered by the back-end; the products are not fetched again
    const inputs = movements.filter((m) => m.transaction.type === TransactionType.Input)
    http.expectOne(`${API_URL}/api/transactions?type=Input`).flush({ transactions: inputs })
    http.expectNone(`${API_URL}/api/products`)
    await fixture.whenStable()
    expect(rows()).toHaveLength(8)

    const select = element.querySelector<HTMLSelectElement>('[data-testid="product-filter"]')!
    select.value = 'p-2'
    select.dispatchEvent(new Event('change'))
    await fixture.whenStable()

    expect(TestBed.inject(Router).url).toBe('/movements?type=input&product=p-2')
    expect(element.textContent).toContain('Nenhuma movimentação encontrada')
    expect(rows()).toHaveLength(1)
  })

  it('searches by note', async () => {
    const { respond, rows, type, fixture } = await setup()
    await respond()

    type('input[type="search"]', 'nota fiscal')
    await fixture.whenStable()

    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toContain('Nota fiscal 1234')
  })

  it('shows the error with a retry when the API fails', async () => {
    const { element, http, fixture } = await setup()
    http
      .expectOne(`${API_URL}/api/transactions`)
      .flush(null, { status: 500, statusText: 'Server Error' })
    http.expectOne(`${API_URL}/api/products`)
    await fixture.whenStable()

    expect(element.textContent).toContain('Não foi possível carregar as movimentações')
  })

  it('only offers active products in the form', async () => {
    const { element, respond, openForm } = await setup()
    await respond()
    openForm()

    const options = [...element.querySelectorAll('select[formControlName="productId"] option')].map(
      (o) => o.textContent!.trim(),
    )
    expect(options).toContain('Martelo (5 em estoque)')
    expect(options.some((o) => o.includes('Serrote antigo'))).toBe(false)
  })

  it('registers an output, updates the stock and adds it to the top of the history', async () => {
    const { element, http, respond, rows, button, type, chooseProduct, submit, openForm } =
      await setup()
    await respond()
    openForm()

    element.querySelector<HTMLButtonElement>('[role="radio"]:last-child')!.click()
    TestBed.tick()
    chooseProduct('p-1')
    type('input[formControlName="quantity"]', '2')
    type('textarea[formControlName="description"]', '  Venda balcão  ')

    const preview = element.querySelector('[data-testid="stock-preview"]')!.textContent!
    expect(preview.replace(/\s+/g, ' ')).toContain('Após a movimentação: 3')
    submit()

    const req = http.expectOne(`${API_URL}/api/transactions`)
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual({
      productId: 'p-1',
      type: TransactionType.Output,
      quantity: 2,
      description: 'Venda balcão',
    })
    req.flush({
      productName: 'Martelo',
      username: 'Maria',
      transaction: {
        id: 't-99',
        productId: 'p-1',
        userId: 'u-1',
        type: TransactionType.Output,
        quantity: 2,
        description: 'Venda balcão',
        createdAt: new Date().toISOString(),
      },
    })
    TestBed.tick()

    expect(element.querySelector('form')).toBeNull()
    expect(element.textContent).toContain('Saída de 2 unidades de Martelo registrada com sucesso.')
    expect(rows()[0]).toContain('Venda balcão')
    expect(element.textContent).toContain('Mostrando 1–10 de 13')

    // The new stock (3) is used by the next movement
    openForm()
    const option = element.querySelector('select[formControlName="productId"] option[value="p-1"]')!
    expect(option.textContent!.trim()).toBe('Martelo (3 em estoque)')
  })

  it('blocks an output larger than the stock with the back-end message', async () => {
    const { element, http, respond, button, type, chooseProduct, submit, openForm } = await setup()
    await respond()
    openForm()

    element.querySelector<HTMLButtonElement>('[role="radio"]:last-child')!.click()
    TestBed.tick()
    chooseProduct('p-1')
    type('input[formControlName="quantity"]', '6')
    submit()

    http.expectNone(`${API_URL}/api/transactions`)
    expect(element.textContent).toContain('Estoque insuficiente: solicitado 6, disponível 5.')
  })

  it('does not submit an invalid form and shows the messages', async () => {
    const { element, respond, type, submit, openForm } = await setup()
    await respond()
    openForm()

    type('input[formControlName="quantity"]', '0')
    submit()

    expect(element.textContent).toContain('Selecione um produto.')
    expect(element.textContent).toContain('A quantidade deve ser maior que zero.')
  })

  it('shows the API error inside the form', async () => {
    const { element, http, respond, type, chooseProduct, submit, openForm } = await setup()
    await respond()
    openForm()

    chooseProduct('p-1')
    type('input[formControlName="quantity"]', '1')
    submit()

    http
      .expectOne(`${API_URL}/api/transactions`)
      .flush(
        { message: 'Não é possível movimentar o estoque de um produto inativo.' },
        { status: 409, statusText: 'Conflict' },
      )
    TestBed.tick()

    expect(element.querySelector('form [role="alert"]')!.textContent).toContain(
      'Não é possível movimentar o estoque de um produto inativo.',
    )
  })
})
