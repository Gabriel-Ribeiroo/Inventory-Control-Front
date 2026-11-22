import { HttpClient, HttpParams } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable } from 'rxjs'
import { API_URL } from '@/app/core/config'
import { TransactionDetails, TransactionType } from '@/app/core/models'

/** Mirrors Core.Usecases.Transactions.GetAll.GetAllTransactionsResponse. */
interface GetAllTransactionsResponse {
  transactions: TransactionDetails[]
}

/** Mirrors Adapters.In.Controllers.Transactions.Dtos.CreateDTO. */
export interface CreateTransactionRequest {
  productId: string
  type: TransactionType
  quantity: number
  description: string | null
}

@Injectable({ providedIn: 'root' })
export class TransactionsService {
  private readonly http = inject(HttpClient)
  private readonly url = `${API_URL}/api/transactions`

  /** Newest first, as the back-end orders them. Without a type, both inputs and outputs come back. */
  getAll(type?: TransactionType): Observable<TransactionDetails[]> {
    let params = new HttpParams()
    if (type) params = params.set('type', type)

    return this.http
      .get<GetAllTransactionsResponse>(this.url, { params })
      .pipe(map((res) => res.transactions))
  }

  /**
   * Any signed-in user. The back-end updates the product's stock in the same commit and answers
   * 409 for an inactive product or an output larger than the stock.
   * The response (CreateTransactionResponse) has the same shape as TransactionDetails.
   */
  create(request: CreateTransactionRequest): Observable<TransactionDetails> {
    return this.http.post<TransactionDetails>(this.url, request)
  }
}
