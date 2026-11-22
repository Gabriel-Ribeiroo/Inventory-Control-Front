import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable } from 'rxjs'
import { API_URL } from '@/app/core/config'

/**
 * Mirrors Core.Usecases.Users.UserResponse.
 * The role is left out: register always creates an Operator, and the API sends the enum as a number.
 */
export interface RegisteredUser {
  id: string
  email: string
  name: string
  isActive: boolean
}

/** Mirrors Core.Usecases.Users.Register.RegisterResponse. */
interface RegisterResponse {
  user: RegisteredUser
}

/** Mirrors Adapters.In.Controllers.Users.Dtos.RegisterDTO. */
export interface RegisterRequest {
  name: string
  email: string
  password: string
}

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient)
  private readonly url = `${API_URL}/api/users`

  /** Admin only. Creates an Operator account. */
  register(request: RegisterRequest): Observable<RegisteredUser> {
    return this.http
      .post<RegisterResponse>(`${this.url}/register`, request)
      .pipe(map((res) => res.user))
  }
}
