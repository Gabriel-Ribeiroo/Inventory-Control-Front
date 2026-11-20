import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable } from 'rxjs'
import { API_URL } from '@/app/core/config'
import { Product } from '@/app/core/models'

/** Mirrors Core.Usecases.Products.GetAll.GetAllProductsResponse. */
interface GetAllProductsResponse {
  products: Product[]
}

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient)
  private readonly url = `${API_URL}/api/products`

  getAll(): Observable<Product[]> {
    return this.http.get<GetAllProductsResponse>(this.url).pipe(map((res) => res.products))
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
