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
})
