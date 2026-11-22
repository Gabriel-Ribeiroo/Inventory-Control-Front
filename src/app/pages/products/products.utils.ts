import { Product } from '@/app/core/models'
import { ProductQuery } from '@/app/core/services/products/products.service'
import { SortDirection } from '@/app/shared/components/table/table'

export type StockLevel = 'out' | 'low' | 'ok'
export type StatusFilter = 'all' | 'active' | 'inactive' | 'low'
export type SortKey = 'name' | 'category' | 'price' | 'currentStock'

export interface ProductSort {
  key: SortKey
  direction: SortDirection
}

export interface ProductFilters {
  search: string
  categoryId: string
  status: StatusFilter
}

export interface ProductSummary {
  total: number
  active: number
  lowStock: number
  stockValue: number
}

/** "out" with no units, "low" below the minimum, "ok" otherwise. */
export function stockLevel(product: Pick<Product, 'currentStock' | 'minimumStock'>): StockLevel {
  if (product.currentStock <= 0) return 'out'
  if (product.currentStock < product.minimumStock) return 'low'
  return 'ok'
}

/** Active product that needs restocking (no units or below the minimum). */
export function needsRestock(product: Product): boolean {
  return product.isActive && stockLevel(product) !== 'ok'
}

export function summarize(products: Product[]): ProductSummary {
  return {
    total: products.length,
    active: products.filter((p) => p.isActive).length,
    lowStock: products.filter(needsRestock).length,
    stockValue: products.reduce((sum, p) => sum + p.price * p.currentStock, 0),
  }
}

const STATUS_FILTERS: readonly StatusFilter[] = ['all', 'active', 'inactive', 'low']

/** Reads the `status` query param, falling back to "all" when it is missing or unknown. */
export function parseStatus(value: string | null | undefined): StatusFilter {
  return STATUS_FILTERS.includes(value as StatusFilter) ? (value as StatusFilter) : 'all'
}

/** The part of the filters the API applies: everything but the search. "low" means active and below the minimum stock. */
export function toProductQuery(status: StatusFilter, categoryId: string): ProductQuery {
  const query: ProductQuery = {}
  if (status === 'active' || status === 'low') query.isActive = true
  if (status === 'low') query.lowStock = true
  if (status === 'inactive') query.isActive = false
  if (categoryId) query.categoryId = categoryId
  return query
}

/** Searches by name or barcode (case and accent insensitive) and applies the category and status filters. */
export function filterProducts(products: Product[], filters: ProductFilters): Product[] {
  const term = normalize(filters.search.trim())

  return products.filter((p) => {
    if (term && !normalize(p.name).includes(term) && !p.barcode.includes(term)) return false
    if (filters.categoryId && p.categoryId !== filters.categoryId) return false
    if (filters.status === 'active') return p.isActive
    if (filters.status === 'inactive') return !p.isActive
    if (filters.status === 'low') return needsRestock(p)
    return true
  })
}

/** Returns a sorted copy. `categoryName` resolves the category column, which is sorted by name, not by id. */
export function sortProducts(
  products: Product[],
  sort: ProductSort,
  categoryName: (id: string) => string,
): Product[] {
  const value = (p: Product): string | number =>
    sort.key === 'category' ? categoryName(p.categoryId) : p[sort.key]
  const factor = sort.direction === 'asc' ? 1 : -1

  return [...products].sort((a, b) => {
    const va = value(a)
    const vb = value(b)
    const result =
      typeof va === 'number' && typeof vb === 'number'
        ? va - vb
        : String(va).localeCompare(String(vb), 'pt-BR', { sensitivity: 'base' })
    return result * factor
  })
}

/** Clicking the sorted column flips its direction; clicking another column sorts it ascending. */
export function nextSort<K extends string>(
  current: { key: K; direction: SortDirection },
  key: K,
): { key: K; direction: SortDirection } {
  if (current.key !== key) return { key, direction: 'asc' }
  return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
}

/** Same message as Lib.Validators.BarcodeValidator: EAN-13 with 13 digits and a valid check digit. Null when valid. */
export function barcodeError(barcode: string): string | null {
  if (barcode.length !== 13) return 'O código de barras deve conter 13 dígitos.'
  if (!/^\d{13}$/.test(barcode)) return 'O código de barras deve conter apenas números.'

  // Weights alternate 1, 3, 1, 3... over the first 12 digits
  const sum = [...barcode.slice(0, 12)].reduce((acc, d, i) => acc + Number(d) * (i % 2 ? 3 : 1), 0)
  const expected = (10 - (sum % 10)) % 10
  return Number(barcode[12]) === expected ? null : 'Dígito verificador inválido.'
}

/** True when the number has at most 2 decimal places (tolerates floating point noise like 0.1 + 0.2). */
export function hasAtMostTwoDecimals(value: number): boolean {
  const cents = value * 100
  return Math.abs(cents - Math.round(cents)) < 1e-6
}

/** Lowercases and strips accents, for case and accent insensitive search. */
export function normalize(text: string): string {
  // NFD splits "ç" into "c" + a combining mark (\p{M}), which is then dropped
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}
