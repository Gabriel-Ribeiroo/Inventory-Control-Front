import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { API_URL } from '@/app/core/config'
import { RegisteredUser, UsersService } from './users.service'

describe('UsersService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
  })

  afterEach(() => TestBed.inject(HttpTestingController).verify())

  it('registers a user and returns it', () => {
    const service = TestBed.inject(UsersService)
    const http = TestBed.inject(HttpTestingController)
    const request = { name: 'Maria Souza', email: 'maria@inventory.local', password: 'senha-forte' }
    const user: RegisteredUser = {
      id: 'user-2',
      email: request.email,
      name: request.name,
      role: 'Operator',
      isActive: true,
    }

    let result: RegisteredUser | undefined
    service.register(request).subscribe((u) => (result = u))

    const req = http.expectOne(`${API_URL}/api/users/register`)
    expect(req.request.method).toBe('POST')
    expect(req.request.body).toEqual(request)
    req.flush({ user }, { status: 201, statusText: 'Created' })

    expect(result).toEqual(user)
  })
})
