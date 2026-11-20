import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable } from 'rxjs'
import { API_URL } from '@/app/core/config'
import { Category } from '@/app/core/models'

/** Mirrors Core.Usecases.Categories.GetAll.GetAllCategoriesResponse. */
interface GetAllCategoriesResponse {
  categories: Category[]
}

@Injectable({ providedIn: 'root' })
export class CategoriesService {
  private readonly http = inject(HttpClient)
  private readonly url = `${API_URL}/api/categories`

  getAll(): Observable<Category[]> {
    return this.http.get<GetAllCategoriesResponse>(this.url).pipe(map((res) => res.categories))
  }
}
