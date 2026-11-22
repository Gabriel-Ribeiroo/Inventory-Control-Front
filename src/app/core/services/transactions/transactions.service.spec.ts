import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { API_URL } from '@/app/core/config'
import { TransactionDetails, TransactionType } from '@/app/core/models'
import { TransactionsService } from './transactions.service'

const movement: TransactionDetails = {
  productName: 'Martelo',
  username: 'Maria',
  transaction: {
    id: 't-1',
    productId: 'p-1',
    userId: 'u-1',
    type: TransactionType.Input,
    quantity: 5,
    description: null,
    createdAt: '2026-11-22T12:00:00Z',
  },
}

describe('TransactionsService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] })
  })

  afterEach(() => TestBed.inject(HttpTestingController).verify())

  it('unwraps the transaction list from the API response', () => {
    const service = TestBed.inject(TransactionsService)
    const http = TestBed.inject(HttpTestingController)
    let result: TransactionDetails[] = []

    service.getAll().subscribe((list) => (result = list))
    http.expectOne(`${API_URL}/api/transactions`).flush({ transactions: [movement] })

    expect(result).toEqual([movement])
  })

  it('sends the type filter in the query string', () => {
    const service = TestBed.inject(TransactionsService)
    const http = TestBed.inject(HttpTestingController)

    service.getAll(TransactionType.Output).subscribe()
    http.expectOne(`${API_URL}/api/transactions?type=Output`).flush({ transactions: [] })
  })

  it('creates a transaction with POST', () => {
    const service = TestBed.inject(TransactionsService)
    const http = TestBed.inject(HttpTestingController)
    const request = {
      productId: 'p-1',
      type: TransactionType.Input,
      quantity: 5,
      description: null,
    }
    let result: TransactionDetails | undefined

    service.create(request).subscribe((m) => (result = m))
    const req = http.expectOne(`${API_URL}/api/transactions`)
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual(request)
    req.flush(movement)

    expect(result).toEqual(movement)
  })
})
