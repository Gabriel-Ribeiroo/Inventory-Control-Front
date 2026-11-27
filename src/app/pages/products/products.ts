import { CurrencyPipe, DecimalPipe } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core'
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { forkJoin, Observable, of, Subscription } from 'rxjs'
import { apiErrorMessage, isConflict } from '@/app/core/http-error'
import { Category, Product } from '@/app/core/models'
import { AuthService } from '@/app/core/services/auth/auth.service'
import { CategoriesService } from '@/app/core/services/categories/categories.service'
import { ProductQuery, ProductsService } from '@/app/core/services/products/products.service'
import { stockPercent } from '@/app/pages/dashboard/dashboard.utils'
import { Icon, IconName } from '@/app/shared/icon/icon'
import { pageCount, SortDirection, TABLE_IMPORTS } from '@/app/shared/components/table/table'
import {
  barcodeError,
  filterProducts,
  hasAtMostTwoDecimals,
  nextSort,
  parseStatus,
  ProductSort,
  SortKey,
  sortProducts,
  StatusFilter,
  stockLevel,
  StockLevel,
  summarize,
  toProductQuery,
} from './products.utils'

type LoadState = 'loading' | 'error' | 'ready'

interface SummaryCard {
  label: string
  value: number
  icon: IconName
  classes: string
}

export const PAGE_SIZE = 10

/** Same limits as Lib.Validators.ProductValidator on the back-end. */
export const NAME_MIN = 3
export const NAME_MAX = 100
export const BARCODE_LENGTH = 13

const REQUIRED_MESSAGES: Record<string, string> = {
  name: 'Informe o nome do produto.',
  barcode: 'Informe o código de barras.',
  price: 'Informe o preço.',
  minimumStock: 'Informe o estoque mínimo.',
  categoryId: 'Selecione uma categoria.',
}

function barcodeValidator(control: AbstractControl<string>): ValidationErrors | null {
  if (!control.value) return null // left to Validators.required
  const message = barcodeError(control.value)
  return message ? { barcode: message } : null
}

function priceValidator(control: AbstractControl<number | null>): ValidationErrors | null {
  const value = control.value
  if (value === null) return null
  if (value <= 0) return { price: 'O preço deve ser maior que zero.' }
  if (!hasAtMostTwoDecimals(value)) return { price: 'O preço deve ter no máximo 2 casas decimais.' }
  return null
}

function minimumStockValidator(control: AbstractControl<number | null>): ValidationErrors | null {
  const value = control.value
  if (value === null) return null
  if (!Number.isInteger(value)) return { minimumStock: 'Informe um número inteiro.' }
  if (value < 0) return { minimumStock: 'O estoque mínimo não pode ser negativo.' }
  return null
}

@Component({
  selector: 'app-products',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CurrencyPipe, DecimalPipe, ReactiveFormsModule, Icon, ...TABLE_IMPORTS],
  templateUrl: './products.html',
})
export class Products {
  private readonly productsApi = inject(ProductsService)
  private readonly categoriesApi = inject(CategoriesService)
  private readonly auth = inject(AuthService)
  private readonly router = inject(Router)
  private readonly route = inject(ActivatedRoute)

  protected readonly isAdmin = computed(() => this.auth.user()?.role === 'Admin')

  protected readonly state = signal<LoadState>('loading')
  protected readonly loadError = signal<string | null>(null)
  /** Error from activating/deactivating, shown above the table. */
  protected readonly actionError = signal<string | null>(null)
  /** Ids of the products with an activate/deactivate request in flight. */
  protected readonly pending = signal<ReadonlySet<string>>(new Set())

  protected readonly products = signal<Product[]>([])
  protected readonly categories = signal<Category[]>([])
  /** A new product can only go into an active category. */
  protected readonly activeCategories = computed(() => this.categories().filter((c) => c.isActive))

  // ---- Create form (admin only) ----
  protected readonly formOpen = signal(false)
  protected readonly saving = signal(false)
  protected readonly formError = signal<string | null>(null)
  /** Name of the last product created, for the confirmation banner. */
  protected readonly created = signal<string | null>(null)
  protected readonly nameMax = NAME_MAX
  protected readonly barcodeLength = BARCODE_LENGTH

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: [
      '',
      [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.minLength(NAME_MIN),
        Validators.maxLength(NAME_MAX),
      ],
    ],
    barcode: ['', [Validators.required, barcodeValidator]],
    price: [null as number | null, [Validators.required, priceValidator]],
    minimumStock: [0 as number | null, [Validators.required, minimumStockValidator]],
    categoryId: ['', Validators.required],
  })

  // Filters live in the query string (bound by withComponentInputBinding), so they survive a reload
  // and can be shared as a link. Change them through setFilters(), never directly.
  readonly search = input('', { transform: (v: string | undefined) => v ?? '' })
  readonly categoryId = input('', {
    alias: 'category',
    transform: (v: string | undefined) => v ?? '',
  })
  readonly status = input<StatusFilter, string | undefined>('all', { transform: parseStatus })

  /** Filters the API applies; a change triggers a new request. */
  private readonly productQuery = computed(() => toProductQuery(this.status(), this.categoryId()), {
    equal: (a, b) => a.isActive === b.isActive && a.categoryId === b.categoryId,
  })
  private request?: Subscription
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

  // The API already filtered by status and category; filtering again applies the search and keeps the list
  // right after a local change (e.g. deactivating a product while viewing "Ativos").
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
    effect(() => {
      const query = this.productQuery()
      // Categories only need fetching once; the refresh button reloads them too
      untracked(() => this.fetch(query, this.categories().length === 0))
    })
  }

  protected load(): void {
    this.fetch(this.productQuery(), true)
  }

  private fetch(query: ProductQuery, withCategories: boolean): void {
    // Drop a request still in flight so a slower, older response can't overwrite the newer one
    this.request?.unsubscribe()
    this.state.set('loading')
    this.loadError.set(null)

    const categories$: Observable<Category[]> = withCategories
      ? this.categoriesApi.getAll()
      : of(this.categories())

    this.request = forkJoin([this.productsApi.getAll(query), categories$]).subscribe({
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

  /** Writes the filters to the query string; default values are removed from the URL. */
  protected setFilters(
    filters: Partial<{ search: string; categoryId: string; status: StatusFilter }>,
    replaceUrl = false,
  ): void {
    const queryParams: Record<string, string | null> = {}
    if (filters.search !== undefined) queryParams['search'] = filters.search || null
    if (filters.categoryId !== undefined) queryParams['category'] = filters.categoryId || null
    if (filters.status !== undefined)
      queryParams['status'] = filters.status === 'all' ? null : filters.status

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl,
    })
  }

  protected clearFilters(): void {
    this.setFilters({ search: '', categoryId: '', status: 'all' })
  }

  // ---- Create ----

  protected openForm(): void {
    if (!this.isAdmin()) return
    this.created.set(null)
    // Start with the category being filtered, when there is one and it accepts products
    const filtered = this.categoryId()
    if (filtered && this.activeCategories().some((c) => c.id === filtered))
      this.form.controls.categoryId.setValue(filtered)
    this.formOpen.set(true)
  }

  protected closeForm(): void {
    this.formOpen.set(false)
    this.formError.set(null)
    this.form.reset()
  }

  /** First error message of a control, shown only after the user touched it. */
  protected fieldError(name: keyof typeof this.form.controls): string | null {
    const control = this.form.controls[name]
    if (!control.touched || control.valid) return null
    const errors = control.errors ?? {}
    if (errors['required'] || errors['pattern']) return REQUIRED_MESSAGES[name]
    if (errors['minlength'] || errors['maxlength'])
      return 'O nome deve ter entre 3 e 100 caracteres.'
    // Custom validators carry the message as the error value
    const custom = Object.values(errors).find((v) => typeof v === 'string')
    return (custom as string | undefined) ?? 'Valor inválido.'
  }

  protected submit(): void {
    if (this.saving() || !this.isAdmin()) return
    if (this.form.invalid) {
      this.form.markAllAsTouched()
      return
    }

    const { name, barcode, price, minimumStock, categoryId } = this.form.getRawValue()
    this.saving.set(true)
    this.formError.set(null)

    this.productsApi
      .create({
        name: name.trim(),
        barcode,
        price: price!,
        minimumStock: minimumStock!,
        categoryId,
      })
      .subscribe({
        next: (product) => {
          this.saving.set(false)
          this.products.update((list) => [...list, product])
          this.created.set(product.name)
          this.closeForm()
        },
        error: (err: unknown) => {
          this.saving.set(false)
          if (isConflict(err)) {
            // The only uniqueness rule for products is the barcode: flag the field itself
            const barcode = this.form.controls.barcode
            barcode.setErrors({ conflict: apiErrorMessage(err) })
            barcode.markAsTouched()
            return
          }
          this.formError.set(apiErrorMessage(err))
        },
      })
  }

  // ---- Activate / deactivate ----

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
