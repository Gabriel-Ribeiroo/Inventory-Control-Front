import { Category, Product } from '@/app/core/models'
import { normalize } from '@/app/pages/products/products.utils'
import { SortDirection } from '@/app/shared/components/table/table'

export type StatusFilter = 'all' | 'active' | 'inactive'
export type SortKey = 'name' | 'products'

export interface CategorySort {
  key: SortKey
  direction: SortDirection
}

const STATUS_FILTERS: readonly StatusFilter[] = ['all', 'active', 'inactive']

/** Reads the `status` query param, falling back to "all" when it is missing or unknown. */
export function parseStatus(value: string | null | undefined): StatusFilter {
  return STATUS_FILTERS.includes(value as StatusFilter) ? (value as StatusFilter) : 'all'
}

export interface CategoryFilters {
  search: string
  status: StatusFilter
}

/** Products linked to a category: all of them and only the active ones. */
export interface ProductCount {
  total: number
  active: number
}

export interface CategorySummary {
  total: number
  active: number
  inactive: number
  empty: number
}

export const NO_PRODUCTS: ProductCount = { total: 0, active: 0 }

/** Groups the products by category id. Categories with no products are absent from the map. */
export function countProducts(products: Product[]): Map<string, ProductCount> {
  const counts = new Map<string, ProductCount>()
  for (const p of products) {
    const current = counts.get(p.categoryId) ?? NO_PRODUCTS
    counts.set(p.categoryId, {
      total: current.total + 1,
      active: current.active + (p.isActive ? 1 : 0),
    })
  }
  return counts
}

export function summarize(
  categories: Category[],
  counts: ReadonlyMap<string, ProductCount>,
): CategorySummary {
  const active = categories.filter((c) => c.isActive).length
  return {
    total: categories.length,
    active,
    inactive: categories.length - active,
    empty: categories.filter((c) => !counts.has(c.id)).length,
  }
}

/** Searches by name or description (case and accent insensitive) and applies the status filter. */
export function filterCategories(categories: Category[], filters: CategoryFilters): Category[] {
  const term = normalize(filters.search.trim())

  return categories.filter((c) => {
    if (term && !normalize(c.name).includes(term) && !normalize(c.description ?? '').includes(term))
      return false
    if (filters.status === 'active') return c.isActive
    if (filters.status === 'inactive') return !c.isActive
    return true
  })
}

/** Returns a sorted copy. Ties on the product count fall back to the name. */
export function sortCategories(
  categories: Category[],
  sort: CategorySort,
  counts: ReadonlyMap<string, ProductCount>,
): Category[] {
  const factor = sort.direction === 'asc' ? 1 : -1
  const byName = (a: Category, b: Category) =>
    a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
  const total = (c: Category) => (counts.get(c.id) ?? NO_PRODUCTS).total

  return [...categories].sort((a, b) => {
    if (sort.key === 'name') return byName(a, b) * factor
    return (total(a) - total(b)) * factor || byName(a, b)
  })
}
