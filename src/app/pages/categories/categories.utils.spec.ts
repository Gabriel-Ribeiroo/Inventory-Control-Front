import { Category, Product } from '@/app/core/models'
import { countProducts, filterCategories, sortCategories, summarize } from './categories.utils'

const category = (overrides: Partial<Category>): Category => ({
  id: 'c-1',
  name: 'Categoria',
  description: null,
  isActive: true,
  ...overrides,
})

const product = (categoryId: string, isActive = true): Product => ({
  id: `p-${Math.random()}`,
  name: 'Produto',
  barcode: '7890000000001',
  price: 10,
  minimumStock: 5,
  currentStock: 10,
  categoryId,
  isActive,
})

const tools = category({ id: 'c-1', name: 'Ferramentas', description: 'Manuais e elétricas' })
const safety = category({ id: 'c-2', name: 'Segurança', description: 'EPIs', isActive: false })
const paint = category({ id: 'c-3', name: 'Pintura' })
const all = [tools, safety, paint]

const counts = countProducts([product('c-1'), product('c-1', false), product('c-2')])

describe('countProducts', () => {
  it('counts all and active products per category', () => {
    expect(counts.get('c-1')).toEqual({ total: 2, active: 1 })
    expect(counts.get('c-2')).toEqual({ total: 1, active: 1 })
    expect(counts.has('c-3')).toBe(false)
  })
})

describe('summarize', () => {
  it('counts active, inactive and empty categories', () => {
    expect(summarize(all, counts)).toEqual({ total: 3, active: 2, inactive: 1, empty: 1 })
  })
})

describe('filterCategories', () => {
  it('searches by name or description ignoring case and accents', () => {
    expect(filterCategories(all, { search: 'SEGURANCA', status: 'all' })).toEqual([safety])
    expect(filterCategories(all, { search: 'eletricas', status: 'all' })).toEqual([tools])
  })

  it('filters by status', () => {
    expect(filterCategories(all, { search: '', status: 'inactive' })).toEqual([safety])
    expect(filterCategories(all, { search: '', status: 'active' })).toEqual([tools, paint])
  })
})

describe('sortCategories', () => {
  const names = (list: Category[]) => list.map((c) => c.name)

  it('sorts by name in both directions', () => {
    expect(names(sortCategories(all, { key: 'name', direction: 'asc' }, counts))).toEqual([
      'Ferramentas',
      'Pintura',
      'Segurança',
    ])
    expect(names(sortCategories(all, { key: 'name', direction: 'desc' }, counts))).toEqual([
      'Segurança',
      'Pintura',
      'Ferramentas',
    ])
  })

  it('sorts by product count, breaking ties by name', () => {
    const extra = category({ id: 'c-4', name: 'Elétrica' })
    expect(
      names(sortCategories([...all, extra], { key: 'products', direction: 'desc' }, counts)),
    ).toEqual(['Ferramentas', 'Segurança', 'Elétrica', 'Pintura'])
  })
})
