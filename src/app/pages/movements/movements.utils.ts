import { Product, TransactionDetails, TransactionType } from '@/app/core/models'
import { normalize } from '@/app/pages/products/products.utils'
import { SortDirection } from '@/app/shared/components/table/table'

export type TypeFilter = 'all' | 'input' | 'output'
export type MovementSortKey = 'date' | 'product' | 'quantity' | 'user'

export interface MovementSort {
  key: MovementSortKey
  direction: SortDirection
}

/** Filters applied on the client; the type is filtered by the back-end (see typeQuery). */
export interface MovementFilters {
  search: string
  productId: string
}

export interface MovementSummary {
  total: number
  /** Units that came in. */
  inputs: number
  /** Units that went out. */
  outputs: number
  today: number
}

const TYPE_FILTERS: readonly TypeFilter[] = ['all', 'input', 'output']

/** Reads the `type` query param, falling back to "all" when it is missing or unknown. */
export function parseType(value: string | null | undefined): TypeFilter {
  return TYPE_FILTERS.includes(value as TypeFilter) ? (value as TypeFilter) : 'all'
}

/** The `type` query param of GET /api/transactions for a filter; undefined brings both types. */
export function typeQuery(filter: TypeFilter): TransactionType | undefined {
  if (filter === 'input') return TransactionType.Input
  if (filter === 'output') return TransactionType.Output
  return undefined
}

/** Searches by product, user or note (case and accent insensitive) and applies the product filter. */
export function filterMovements(
  movements: TransactionDetails[],
  filters: MovementFilters,
): TransactionDetails[] {
  const term = normalize(filters.search.trim())

  return movements.filter(({ transaction: t, productName, username }) => {
    if (filters.productId && t.productId !== filters.productId) return false
    if (!term) return true
    return [productName, username, t.description ?? ''].some((text) =>
      normalize(text).includes(term),
    )
  })
}

/** Returns a sorted copy. Ties keep the incoming order (newest first from the API). */
export function sortMovements(
  movements: TransactionDetails[],
  sort: MovementSort,
): TransactionDetails[] {
  const factor = sort.direction === 'asc' ? 1 : -1
  const compare = (a: TransactionDetails, b: TransactionDetails): number => {
    switch (sort.key) {
      case 'date':
        return Date.parse(a.transaction.createdAt) - Date.parse(b.transaction.createdAt)
      case 'quantity':
        return signedQuantity(a) - signedQuantity(b)
      case 'product':
        return a.productName.localeCompare(b.productName, 'pt-BR', { sensitivity: 'base' })
      case 'user':
        return a.username.localeCompare(b.username, 'pt-BR', { sensitivity: 'base' })
    }
  }
  return [...movements].sort((a, b) => compare(a, b) * factor)
}

/** Positive for an input, negative for an output. */
export function signedQuantity({ transaction: t }: TransactionDetails): number {
  return t.type === TransactionType.Input ? t.quantity : -t.quantity
}

export function summarizeMovements(
  movements: TransactionDetails[],
  now = new Date(),
): MovementSummary {
  const summary: MovementSummary = { total: movements.length, inputs: 0, outputs: 0, today: 0 }
  for (const { transaction: t } of movements) {
    if (t.type === TransactionType.Input) summary.inputs += t.quantity
    else summary.outputs += t.quantity
    if (isSameDay(new Date(t.createdAt), now)) summary.today++
  }
  return summary
}

/** Same calendar day in the browser's time zone. */
export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

/** Stock the product would have after the movement. */
export function stockAfter(
  product: Pick<Product, 'currentStock'>,
  type: TransactionType,
  quantity: number,
): number {
  return type === TransactionType.Input
    ? product.currentStock + quantity
    : product.currentStock - quantity
}

/** Same message as Product.RemoveStock on the back-end (409). Null when the stock is enough. */
export function insufficientStockError(
  product: Pick<Product, 'currentStock'>,
  type: TransactionType,
  quantity: number,
): string | null {
  if (type !== TransactionType.Output || quantity <= product.currentStock) return null
  return `Estoque insuficiente: solicitado ${quantity}, disponível ${product.currentStock}.`
}
