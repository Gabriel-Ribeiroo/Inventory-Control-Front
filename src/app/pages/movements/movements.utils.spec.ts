import { TransactionDetails, TransactionType } from '@/app/core/models'
import {
  filterMovements,
  insufficientStockError,
  isSameDay,
  parseType,
  sortMovements,
  stockAfter,
  summarizeMovements,
  typeQuery,
} from './movements.utils'

const movement = (
  id: string,
  overrides: Partial<TransactionDetails['transaction']> & {
    productName?: string
    username?: string
  } = {},
): TransactionDetails => {
  const { productName = 'Produto', username = 'Maria', ...transaction } = overrides
  return {
    productName,
    username,
    transaction: {
      id,
      productId: 'p-1',
      userId: 'u-1',
      type: TransactionType.Input,
      quantity: 1,
      description: null,
      createdAt: '2026-11-22T12:00:00',
      ...transaction,
    },
  }
}

const hammerIn = movement('t-1', {
  productName: 'Martelo',
  quantity: 10,
  createdAt: '2026-11-20T09:00:00',
})
const screwOut = movement('t-2', {
  productName: 'Parafuso',
  productId: 'p-2',
  type: TransactionType.Output,
  quantity: 4,
  username: 'João',
  description: 'Pedido da obra',
  createdAt: '2026-11-22T10:00:00',
})
const glueIn = movement('t-3', {
  productName: 'Cola instantânea',
  productId: 'p-3',
  quantity: 2,
  createdAt: '2026-11-22T15:00:00',
})
const all = [glueIn, screwOut, hammerIn]

describe('parseType', () => {
  it('accepts the known values and falls back to all', () => {
    expect(parseType('input')).toBe('input')
    expect(parseType('output')).toBe('output')
    expect(parseType('whatever')).toBe('all')
    expect(parseType(undefined)).toBe('all')
  })
})

describe('typeQuery', () => {
  it('maps the filter to the back-end type', () => {
    expect(typeQuery('input')).toBe(TransactionType.Input)
    expect(typeQuery('output')).toBe(TransactionType.Output)
    expect(typeQuery('all')).toBeUndefined()
  })
})

describe('filterMovements', () => {
  const none = { search: '', productId: '' } as const

  it('filters by product', () => {
    expect(filterMovements(all, { ...none, productId: 'p-1' })).toEqual([hammerIn])
  })

  it('searches product, user and note ignoring case and accents', () => {
    expect(filterMovements(all, { ...none, search: 'INSTANTANEA' })).toEqual([glueIn])
    expect(filterMovements(all, { ...none, search: 'joao' })).toEqual([screwOut])
    expect(filterMovements(all, { ...none, search: 'obra' })).toEqual([screwOut])
  })
})

describe('sortMovements', () => {
  it('sorts by date, quantity (signed) and product', () => {
    const ids = (list: TransactionDetails[]) => list.map((m) => m.transaction.id)
    expect(ids(sortMovements(all, { key: 'date', direction: 'asc' }))).toEqual([
      't-1',
      't-2',
      't-3',
    ])
    expect(ids(sortMovements(all, { key: 'quantity', direction: 'desc' }))).toEqual([
      't-1',
      't-3',
      't-2',
    ])
    expect(ids(sortMovements(all, { key: 'product', direction: 'asc' }))).toEqual([
      't-3',
      't-1',
      't-2',
    ])
  })

  it('does not change the original list', () => {
    const copy = [...all]
    sortMovements(all, { key: 'date', direction: 'asc' })
    expect(all).toEqual(copy)
  })
})

describe('summarizeMovements', () => {
  it('adds the units in and out and counts the ones from today', () => {
    expect(summarizeMovements(all, new Date('2026-11-22T18:00:00'))).toEqual({
      total: 3,
      inputs: 12,
      outputs: 4,
      today: 2,
    })
  })
})

describe('isSameDay', () => {
  it('compares the calendar day', () => {
    expect(isSameDay(new Date('2026-11-22T00:01:00'), new Date('2026-11-22T23:59:00'))).toBe(true)
    expect(isSameDay(new Date('2026-11-21T23:59:00'), new Date('2026-11-22T00:01:00'))).toBe(false)
  })
})

describe('stock helpers', () => {
  it('computes the stock after the movement', () => {
    expect(stockAfter({ currentStock: 5 }, TransactionType.Input, 3)).toBe(8)
    expect(stockAfter({ currentStock: 5 }, TransactionType.Output, 3)).toBe(2)
  })

  it('uses the back-end message when an output is larger than the stock', () => {
    expect(insufficientStockError({ currentStock: 5 }, TransactionType.Output, 6)).toBe(
      'Estoque insuficiente: solicitado 6, disponível 5.',
    )
    expect(insufficientStockError({ currentStock: 5 }, TransactionType.Output, 5)).toBeNull()
    expect(insufficientStockError({ currentStock: 0 }, TransactionType.Input, 6)).toBeNull()
  })
})
