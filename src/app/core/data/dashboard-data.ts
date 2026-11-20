import { Injectable, signal } from '@angular/core'
import { IconName } from '@/app/shared/icon/icon'
import { Product, TransactionDetails, TransactionType } from '@/app/core/models'

export type Accent = 'indigo' | 'emerald' | 'amber' | 'rose'

export interface StatCard {
  label: string
  value: number
  hint: string
  icon: IconName
  accent: Accent
}

export interface DailyMovement {
  day: string
  inputs: number
  outputs: number
}

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

const transaction = (
  id: number,
  productName: string,
  type: TransactionType,
  quantity: number,
  username: string,
  minutes: number,
  description: string | null = null,
): TransactionDetails => ({
  productName,
  username,
  transaction: {
    id: `t-${id}`,
    productId: `p-${id}`,
    userId: 'u-1',
    type,
    quantity,
    description,
    createdAt: minutesAgo(minutes),
  },
})

const product = (
  id: number,
  name: string,
  currentStock: number,
  minimumStock: number,
): Product => ({
  id: `p-${id}`,
  name,
  barcode: '7891234567895',
  price: 10,
  minimumStock,
  currentStock,
  categoryId: 'c-1',
  isActive: true,
})

/**
 * Dashboard data source.
 * For now it serves mocked data; later each signal can be fed by HttpClient calls to the API
 * (GET /api/products, /api/categories and /api/transactions) without changing the page.
 */
@Injectable({ providedIn: 'root' })
export class DashboardData {
  readonly stats = signal<StatCard[]>([
    {
      label: 'Produtos ativos',
      value: 128,
      hint: '+6 este mês',
      icon: 'package',
      accent: 'indigo',
    },
    { label: 'Categorias', value: 14, hint: '2 novas', icon: 'tag', accent: 'emerald' },
    {
      label: 'Movimentações hoje',
      value: 37,
      hint: '+12% que ontem',
      icon: 'swap',
      accent: 'amber',
    },
    {
      label: 'Abaixo do mínimo',
      value: 5,
      hint: 'Precisam de reposição',
      icon: 'alert',
      accent: 'rose',
    },
  ])

  readonly weeklyMovements = signal<DailyMovement[]>([
    { day: 'Seg', inputs: 42, outputs: 28 },
    { day: 'Ter', inputs: 30, outputs: 35 },
    { day: 'Qua', inputs: 55, outputs: 40 },
    { day: 'Qui', inputs: 26, outputs: 22 },
    { day: 'Sex', inputs: 61, outputs: 48 },
    { day: 'Sáb', inputs: 18, outputs: 30 },
    { day: 'Dom', inputs: 12, outputs: 9 },
  ])

  readonly lowStock = signal<Product[]>([
    product(1, 'Parafuso sextavado 8mm', 4, 20),
    product(2, 'Fita isolante 19mm', 7, 15),
    product(3, 'Luva de proteção M', 3, 10),
    product(4, 'Broca de aço 6mm', 9, 12),
    product(5, 'Cabo flexível 2,5mm', 11, 14),
  ])

  readonly recentTransactions = signal<TransactionDetails[]>([
    transaction(
      1,
      'Parafuso sextavado 8mm',
      TransactionType.Output,
      16,
      'Maria',
      8,
      'Venda balcão',
    ),
    transaction(
      2,
      'Tinta acrílica branca 18L',
      TransactionType.Input,
      24,
      'João',
      35,
      'Pedido fornecedor',
    ),
    transaction(3, 'Fita isolante 19mm', TransactionType.Output, 8, 'Admin', 62),
    transaction(4, 'Martelo unha 27mm', TransactionType.Input, 10, 'Maria', 140, 'Reposição'),
    transaction(5, 'Luva de proteção M', TransactionType.Output, 5, 'João', 210),
  ])
}
