import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { API_URL } from '@/app/core/config'
import { Category } from '@/app/core/models'
import { CategoriesService } from './categories.service'

describe('CategoriesService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] })
  })

  afterEach(() => TestBed.inject(HttpTestingController).verify())

  it('unwraps the category list from the API response', () => {
    const service = TestBed.inject(CategoriesService)
    const http = TestBed.inject(HttpTestingController)
    const categories: Category[] = [
      { id: 'c-1', name: 'Ferramentas', description: null, isActive: true },
      { id: 'c-2', name: 'Segurança', description: 'EPIs', isActive: false },
    ]
    let result: Category[] = []

    service.getAll().subscribe((list) => (result = list))
    const req = http.expectOne(`${API_URL}/api/categories`)
    expect(req.request.method).toBe('GET')
    req.flush({ categories })

    expect(result).toEqual(categories)
  })

  it('propagates API errors to the caller', () => {
    const service = TestBed.inject(CategoriesService)
    const http = TestBed.inject(HttpTestingController)
    let status = 0

    service.getAll().subscribe({ error: (err) => (status = err.status) })
    http
      .expectOne(`${API_URL}/api/categories`)
      .flush(null, { status: 500, statusText: 'Server Error' })

    expect(status).toBe(500)
  })
})
