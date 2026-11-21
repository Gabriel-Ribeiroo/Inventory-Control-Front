import { HttpClient, HttpParams } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable } from 'rxjs'
import { API_URL } from '@/app/core/config'
import { Product } from '@/app/core/models'

/** Mirrors Core.Usecases.Products.GetAll.GetAllProductsResponse. */
interface GetAllProductsResponse {
  products: Product[]
}

/** Mirrors the query string of GET /api/products (Core.Usecases.Products.GetAll.GetAllProductsQuery). Omitted fields are not filtered. */
export interface ProductQuery {
  isActive?: boolean
  /** true: only products below the minimum stock; false: only products at or above it. */
  lowStock?: boolean
  categoryId?: string
}

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient)
  private readonly url = `${API_URL}/api/products`

  getAll(query: ProductQuery = {}): Observable<Product[]> {
    let params = new HttpParams()
    if (query.isActive !== undefined) params = params.set('isActive', query.isActive)
    if (query.lowStock !== undefined) params = params.set('lowStock', query.lowStock)
    if (query.categoryId) params = params.set('categoryId', query.categoryId)

    return this.http
      .get<GetAllProductsResponse>(this.url, { params })
      .pipe(map((res) => res.products))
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
