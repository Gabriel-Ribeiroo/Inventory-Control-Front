import { Product } from '@/app/core/models'
import {
  barcodeError,
  filterProducts,
  hasAtMostTwoDecimals,
  nextSort,
  parseStatus,
  sortProducts,
  stockLevel,
  summarize,
  toProductQuery,
} from './products.utils'

const product = (overrides: Partial<Product>): Product => ({
  id: 'p-1',
  name: 'Produto',
  barcode: '7890000000001',
  price: 10,
  minimumStock: 5,
  currentStock: 10,
  categoryId: 'c-1',
  isActive: true,
  ...overrides,
})

const hammer = product({
  id: 'p-1',
  name: 'Martelo',
  price: 50,
  currentStock: 2,
  categoryId: 'c-2',
})
const screw = product({ id: 'p-2', name: 'Parafuso', barcode: '7891112223334', price: 0.5 })
const glove = product({ id: 'p-3', name: 'Luva de proteção', currentStock: 0, isActive: false })
const all = [hammer, screw, glove]

describe('stockLevel', () => {
  it('classifies the stock against the minimum', () => {
    expect(stockLevel({ currentStock: 0, minimumStock: 5 })).toBe('out')
    expect(stockLevel({ currentStock: 4, minimumStock: 5 })).toBe('low')
    expect(stockLevel({ currentStock: 5, minimumStock: 5 })).toBe('ok')
  })
})

describe('summarize', () => {
  it('counts active products, those needing restock and the stock value', () => {
    expect(summarize(all)).toEqual({
      total: 3,
      active: 2,
      lowStock: 1, // the inactive glove is not counted
      stockValue: 50 * 2 + 0.5 * 10,
    })
  })
})

describe('filterProducts', () => {
  const none = { search: '', categoryId: '', status: 'all' as const }

  it('searches by name ignoring case and accents, or by barcode', () => {
    expect(filterProducts(all, { ...none, search: 'PROTECAO' })).toEqual([glove])
    expect(filterProducts(all, { ...none, search: '1112223' })).toEqual([screw])
  })

  it('filters by category and status', () => {
    expect(filterProducts(all, { ...none, categoryId: 'c-2' })).toEqual([hammer])
    expect(filterProducts(all, { ...none, status: 'inactive' })).toEqual([glove])
    expect(filterProducts(all, { ...none, status: 'low' })).toEqual([hammer])
  })
})

describe('sortProducts', () => {
  const names = (list: Product[]) => list.map((p) => p.name)

  it('sorts numbers and text in both directions', () => {
    expect(names(sortProducts(all, { key: 'price', direction: 'desc' }, () => ''))).toEqual([
      'Martelo',
      'Luva de proteção',
      'Parafuso',
    ])
    expect(names(sortProducts(all, { key: 'name', direction: 'asc' }, () => ''))).toEqual([
      'Luva de proteção',
      'Martelo',
      'Parafuso',
    ])
  })

  it('sorts the category column by name', () => {
    const categoryName = (id: string) => (id === 'c-2' ? 'Ferramentas' : 'Segurança')
    const sorted = sortProducts(
      [screw, hammer],
      { key: 'category', direction: 'asc' },
      categoryName,
    )
    expect(names(sorted)).toEqual(['Martelo', 'Parafuso'])
  })
})

describe('nextSort', () => {
  it('flips the current column and starts other columns ascending', () => {
    expect(nextSort({ key: 'name', direction: 'asc' }, 'name')).toEqual({
      key: 'name',
      direction: 'desc',
    })
    expect(nextSort({ key: 'name', direction: 'desc' }, 'price')).toEqual({
      key: 'price',
      direction: 'asc',
    })
  })
})

describe('parseStatus', () => {
  it('accepts the known filters and falls back to "all"', () => {
    expect(parseStatus('inactive')).toBe('inactive')
    expect(parseStatus('low')).toBe('low')
    expect(parseStatus('whatever')).toBe('all')
    expect(parseStatus(undefined)).toBe('all')
  })
})

describe('toProductQuery', () => {
  it('maps the status and category to the API query', () => {
    expect(toProductQuery('all', '')).toEqual({})
    expect(toProductQuery('active', 'c-1')).toEqual({ isActive: true, categoryId: 'c-1' })
    expect(toProductQuery('inactive', '')).toEqual({ isActive: false })
    expect(toProductQuery('low', 'c-1')).toEqual({
      isActive: true,
      lowStock: true,
      categoryId: 'c-1',
    })
  })
})

describe('barcodeError', () => {
  it('accepts a valid EAN-13', () => {
    expect(barcodeError('7891234567895')).toBeNull()
    expect(barcodeError('4006381333931')).toBeNull()
  })

  it('rejects the wrong length', () => {
    expect(barcodeError('789123456789')).toBe('O código de barras deve conter 13 dígitos.')
    expect(barcodeError('')).toBe('O código de barras deve conter 13 dígitos.')
  })

  it('rejects non-digits', () => {
    expect(barcodeError('78912345678a5')).toBe('O código de barras deve conter apenas números.')
  })

  it('rejects a wrong check digit', () => {
    expect(barcodeError('7891234567890')).toBe('Dígito verificador inválido.')
  })
})

describe('hasAtMostTwoDecimals', () => {
  it('accepts up to 2 decimal places, ignoring floating point noise', () => {
    expect(hasAtMostTwoDecimals(10)).toBe(true)
    expect(hasAtMostTwoDecimals(39.9)).toBe(true)
    expect(hasAtMostTwoDecimals(0.1 + 0.2)).toBe(true)
    expect(hasAtMostTwoDecimals(19.99)).toBe(true)
  })

  it('rejects more than 2 decimal places', () => {
    expect(hasAtMostTwoDecimals(1.005)).toBe(false)
    expect(hasAtMostTwoDecimals(9.999)).toBe(false)
  })
})
