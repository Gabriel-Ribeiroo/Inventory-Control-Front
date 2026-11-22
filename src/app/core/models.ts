/** Mirrors Core.Domain.Transaction.TransactionType on the back-end, which serializes enums by name. */
export enum TransactionType {
  Input = 'Input',
  Output = 'Output',
}

/** Mirrors Core.Domain.Category.Category. */
export interface Category {
  id: string
  name: string
  description: string | null
  isActive: boolean
}

/** Mirrors Core.Domain.Product.Product. */
export interface Product {
  id: string
  name: string
  barcode: string
  price: number
  minimumStock: number
  currentStock: number
  categoryId: string
  isActive: boolean
}

/** Mirrors Core.Domain.Transaction.Transaction. */
export interface Transaction {
  id: string
  productId: string
  userId: string
  type: TransactionType
  description: string | null
  quantity: number
  createdAt: string
}

/** Mirrors the TransactionDetails read model returned by GET /api/transactions. */
export interface TransactionDetails {
  transaction: Transaction
  productName: string
  username: string
}
