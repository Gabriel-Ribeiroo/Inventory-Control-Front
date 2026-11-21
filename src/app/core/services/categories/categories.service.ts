import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable } from 'rxjs'
import { API_URL } from '@/app/core/config'
import { Category } from '@/app/core/models'

/** Mirrors Core.Usecases.Categories.GetAll.GetAllCategoriesResponse. */
interface GetAllCategoriesResponse {
  categories: Category[]
}

/** Mirrors Core.Usecases.Categories.Create.CreateCategoryResponse. */
interface CreateCategoryResponse {
  category: Category
}

/** Mirrors Adapters.In.Controllers.Categories.Dtos.CreateDTO. */
export interface CreateCategoryRequest {
  name: string
  description: string | null
}

@Injectable({ providedIn: 'root' })
export class CategoriesService {
  private readonly http = inject(HttpClient)
  private readonly url = `${API_URL}/api/categories`

  getAll(): Observable<Category[]> {
    return this.http.get<GetAllCategoriesResponse>(this.url).pipe(map((res) => res.categories))
  }

  /** Admin only. */
  create(request: CreateCategoryRequest): Observable<Category> {
    return this.http
      .post<CreateCategoryResponse>(this.url, request)
      .pipe(map((res) => res.category))
  }

  /** Admin only. */
  activate(id: string): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/activate`, null)
  }

  /** Admin only. */
  deactivate(id: string): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/deactivate`, null)
  }
}
