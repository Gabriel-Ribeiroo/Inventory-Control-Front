import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { API_URL } from '@/app/core/config'
import { Product } from '@/app/core/models'
import { ProductsService } from './products.service'

describe('ProductsService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] })
  })

  afterEach(() => TestBed.inject(HttpTestingController).verify())

  it('unwraps the product list from the API response', () => {
    const service = TestBed.inject(ProductsService)
    const http = TestBed.inject(HttpTestingController)
    const products = [{ id: 'p-1', name: 'Martelo' }] as Product[]
    let result: Product[] = []

    service.getAll().subscribe((list) => (result = list))
    http.expectOne(`${API_URL}/api/products`).flush({ products })

    expect(result).toEqual(products)
  })

  it('sends the filters as query params', () => {
    const service = TestBed.inject(ProductsService)
    const http = TestBed.inject(HttpTestingController)

    service.getAll({ isActive: true, lowStock: true, categoryId: 'c-1' }).subscribe()
    http
      .expectOne(`${API_URL}/api/products?isActive=true&lowStock=true&categoryId=c-1`)
      .flush({ products: [] })
  })

  it('activates and deactivates with PATCH', () => {
    const service = TestBed.inject(ProductsService)
    const http = TestBed.inject(HttpTestingController)

    service.activate('p-1').subscribe()
    service.deactivate('p-2').subscribe()

    expect(http.expectOne(`${API_URL}/api/products/p-1/activate`).request.method).toBe('PATCH')
    expect(http.expectOne(`${API_URL}/api/products/p-2/deactivate`).request.method).toBe('PATCH')
  })

  it('creates a product and unwraps it from the response', () => {
    const service = TestBed.inject(ProductsService)
    const http = TestBed.inject(HttpTestingController)
    const request = {
      name: 'Martelo',
      barcode: '7891234567895',
      price: 39.9,
      minimumStock: 5,
      categoryId: 'c-1',
    }
    const created: Product = { ...request, id: 'p-9', currentStock: 0, isActive: true }
    let result: Product | undefined

    service.create(request).subscribe((p) => (result = p))
    const req = http.expectOne(`${API_URL}/api/products`)
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual(request)
    req.flush({ product: created })

    expect(result).toEqual(created)
  })
})
