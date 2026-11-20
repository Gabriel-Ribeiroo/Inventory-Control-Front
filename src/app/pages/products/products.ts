import { CurrencyPipe, DecimalPipe } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core'
import { forkJoin } from 'rxjs'
import { apiErrorMessage } from '@/app/core/http-error'
import { Category, Product } from '@/app/core/models'
import { AuthService } from '@/app/core/services/auth/auth.service'
import { CategoriesService } from '@/app/core/services/categories/categories.service'
import { ProductsService } from '@/app/core/services/products/products.service'
import { stockPercent } from '@/app/pages/dashboard/dashboard.utils'
import { Icon, IconName } from '@/app/shared/icon/icon'
import { pageCount, SortDirection, TABLE_IMPORTS } from '@/app/shared/components/table/table'
import {
  filterProducts,
  nextSort,
  ProductSort,
  SortKey,
  sortProducts,
  StatusFilter,
  stockLevel,
  StockLevel,
  summarize,
} from './products.utils'

type LoadState = 'loading' | 'error' | 'ready'

interface SummaryCard {
  label: string
  value: number
  icon: IconName
  classes: string
}

export const PAGE_SIZE = 10

@Component({
  selector: 'app-products',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, DecimalPipe, Icon, ...TABLE_IMPORTS],
  templateUrl: './products.html',
})
export class Products {
  private readonly productsApi = inject(ProductsService)
  private readonly categoriesApi = inject(CategoriesService)
  private readonly auth = inject(AuthService)

  protected readonly isAdmin = computed(() => this.auth.user()?.role === 'Admin')

  protected readonly state = signal<LoadState>('loading')
  protected readonly loadError = signal<string | null>(null)
  /** Error from activating/deactivating, shown above the table. */
  protected readonly actionError = signal<string | null>(null)
  /** Ids of the products with an activate/deactivate request in flight. */
  protected readonly pending = signal<ReadonlySet<string>>(new Set())

  protected readonly products = signal<Product[]>([])
  protected readonly categories = signal<Category[]>([])

  protected readonly search = signal('')
  protected readonly categoryId = signal('')
  protected readonly status = signal<StatusFilter>('all')
  protected readonly sort = signal<ProductSort>({ key: 'name', direction: 'asc' })
  /** Goes back to the first page whenever a filter or the sort changes. */
  protected readonly page = linkedSignal({
    source: () => [this.search(), this.categoryId(), this.status(), this.sort()],
    computation: () => 1,
  })

  protected readonly pageSize = PAGE_SIZE
  protected readonly summary = computed(() => summarize(this.products()))
  protected readonly summaryCards = computed<SummaryCard[]>(() => {
    const s = this.summary()
    return [
      {
        label: 'Produtos cadastrados',
        value: s.total,
        icon: 'package',
        classes: 'bg-indigo-50 text-indigo-600',
      },
      {
        label: 'Produtos ativos',
        value: s.active,
        icon: 'trending',
        classes: 'bg-emerald-50 text-emerald-600',
      },
      {
        label: 'Precisam de reposição',
        value: s.lowStock,
        icon: 'alert',
        classes: 'bg-rose-50 text-rose-600',
      },
    ]
  })

  private readonly categoryNames = computed(
    () => new Map(this.categories().map((c) => [c.id, c.name])),
  )

  protected readonly filtered = computed(() =>
    sortProducts(
      filterProducts(this.products(), {
        search: this.search(),
        categoryId: this.categoryId(),
        status: this.status(),
      }),
      this.sort(),
      (id) => this.categoryName(id),
    ),
  )

  /** Current page, kept in range when the list shrinks (e.g. deactivating the last item of a filtered page). */
  protected readonly currentPage = computed(() =>
    Math.min(this.page(), pageCount(this.filtered().length, PAGE_SIZE)),
  )

  protected readonly rows = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE
    return this.filtered().slice(start, start + PAGE_SIZE)
  })

  protected readonly hasFilters = computed(
    () => this.search() !== '' || this.categoryId() !== '' || this.status() !== 'all',
  )

  protected readonly statusOptions: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'Todos' },
    { value: 'active', label: 'Ativos' },
    { value: 'inactive', label: 'Inativos' },
    { value: 'low', label: 'Repor estoque' },
  ]

  protected readonly stockBadges: Record<StockLevel, { label: string; classes: string }> = {
    ok: { label: 'Em estoque', classes: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
    low: { label: 'Estoque baixo', classes: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
    out: { label: 'Sem estoque', classes: 'bg-rose-50 text-rose-700 ring-rose-600/20' },
  }

  protected readonly stockLevel = stockLevel
  protected readonly stockPercent = stockPercent

  constructor() {
    this.load()
  }

  protected load(): void {
    this.state.set('loading')
    this.loadError.set(null)

    forkJoin([this.productsApi.getAll(), this.categoriesApi.getAll()]).subscribe({
      next: ([products, categories]) => {
        this.products.set(products)
        this.categories.set(categories)
        this.state.set('ready')
      },
      error: (err: unknown) => {
        this.loadError.set(apiErrorMessage(err))
        this.state.set('error')
      },
    })
  }

  protected categoryName(id: string): string {
    return this.categoryNames().get(id) ?? '—'
  }

  protected sortDirection(key: SortKey): SortDirection | null {
    const sort = this.sort()
    return sort.key === key ? sort.direction : null
  }

  protected sortBy(key: SortKey): void {
    this.sort.update((current) => nextSort(current, key))
  }

  protected clearFilters(): void {
    this.search.set('')
    this.categoryId.set('')
    this.status.set('all')
  }

  protected isPending(id: string): boolean {
    return this.pending().has(id)
  }

  /** Flips the product right away and rolls it back if the API refuses. */
  protected toggleActive(product: Product): void {
    if (this.isPending(product.id)) return

    const activate = !product.isActive
    this.actionError.set(null)
    this.setActive(product.id, activate)
    this.setPending(product.id, true)

    const request = activate
      ? this.productsApi.activate(product.id)
      : this.productsApi.deactivate(product.id)

    request.subscribe({
      next: () => this.setPending(product.id, false),
      error: (err: unknown) => {
        this.setActive(product.id, !activate)
        this.setPending(product.id, false)
        this.actionError.set(apiErrorMessage(err))
      },
    })
  }

  private setActive(id: string, isActive: boolean): void {
    this.products.update((list) => list.map((p) => (p.id === id ? { ...p, isActive } : p)))
  }

  private setPending(id: string, value: boolean): void {
    this.pending.update((current) => {
      const next = new Set(current)
      if (value) next.add(id)
      else next.delete(id)
      return next
    })
  }
}
