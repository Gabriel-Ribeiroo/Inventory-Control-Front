import { DecimalPipe } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core'
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { forkJoin } from 'rxjs'
import { apiErrorMessage, isConflict } from '@/app/core/http-error'
import { Category, Product } from '@/app/core/models'
import { AuthService } from '@/app/core/services/auth/auth.service'
import { CategoriesService } from '@/app/core/services/categories/categories.service'
import { ProductsService } from '@/app/core/services/products/products.service'
import { nextSort } from '@/app/pages/products/products.utils'
import { Icon, IconName } from '@/app/shared/icon/icon'
import { pageCount, SortDirection, TABLE_IMPORTS } from '@/app/shared/components/table/table'
import {
  CategorySort,
  countProducts,
  filterCategories,
  NO_PRODUCTS,
  parseStatus,
  ProductCount,
  SortKey,
  sortCategories,
  StatusFilter,
  summarize,
} from './categories.utils'

type LoadState = 'loading' | 'error' | 'ready'

interface SummaryCard {
  label: string
  value: number
  icon: IconName
  classes: string
}

export const PAGE_SIZE = 10

/** Same limits as Lib.Validators.CategoryValidator on the back-end. */
export const NAME_MIN = 3
export const NAME_MAX = 50
export const DESCRIPTION_MAX = 200

@Component({
  selector: 'app-categories',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, ReactiveFormsModule, Icon, ...TABLE_IMPORTS],
  templateUrl: './categories.html',
})
export class Categories {
  private readonly categoriesApi = inject(CategoriesService)
  private readonly productsApi = inject(ProductsService)
  private readonly auth = inject(AuthService)
  private readonly router = inject(Router)
  private readonly route = inject(ActivatedRoute)

  protected readonly isAdmin = computed(() => this.auth.user()?.role === 'Admin')

  protected readonly state = signal<LoadState>('loading')
  protected readonly loadError = signal<string | null>(null)
  /** Error from activating/deactivating, shown above the table. */
  protected readonly actionError = signal<string | null>(null)
  /** Ids of the categories with an activate/deactivate request in flight. */
  protected readonly pending = signal<ReadonlySet<string>>(new Set())

  protected readonly categories = signal<Category[]>([])
  private readonly products = signal<Product[]>([])

  // ---- Create form (admin only) ----
  protected readonly formOpen = signal(false)
  protected readonly saving = signal(false)
  protected readonly formError = signal<string | null>(null)
  /** Name of the last category created, for the confirmation banner. */
  protected readonly created = signal<string | null>(null)
  protected readonly nameMax = NAME_MAX
  protected readonly descriptionMax = DESCRIPTION_MAX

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
    description: ['', Validators.maxLength(DESCRIPTION_MAX)],
  })

  // ---- Filters, sort and pagination ----
  // Filters live in the query string (bound by withComponentInputBinding), so they survive a reload
  // and can be shared as a link. Change them through setFilters(), never directly.
  readonly search = input('', { transform: (v: string | undefined) => v ?? '' })
  readonly status = input<StatusFilter, string | undefined>('all', { transform: parseStatus })
  protected readonly sort = signal<CategorySort>({ key: 'name', direction: 'asc' })
  /** Goes back to the first page whenever a filter or the sort changes. */
  protected readonly page = linkedSignal({
    source: () => [this.search(), this.status(), this.sort()],
    computation: () => 1,
  })

  protected readonly pageSize = PAGE_SIZE
  private readonly counts = computed(() => countProducts(this.products()))
  protected readonly summary = computed(() => summarize(this.categories(), this.counts()))
  protected readonly summaryCards = computed<SummaryCard[]>(() => {
    const s = this.summary()
    return [
      {
        label: 'Categorias cadastradas',
        value: s.total,
        icon: 'tag',
        classes: 'bg-indigo-50 text-indigo-600',
      },
      {
        label: 'Categorias ativas',
        value: s.active,
        icon: 'trending',
        classes: 'bg-emerald-50 text-emerald-600',
      },
      {
        label: 'Categorias inativas',
        value: s.inactive,
        icon: 'alert',
        classes: 'bg-rose-50 text-rose-600',
      },
      {
        label: 'Sem produtos',
        value: s.empty,
        icon: 'package',
        classes: 'bg-amber-50 text-amber-600',
      },
    ]
  })

  protected readonly filtered = computed(() =>
    sortCategories(
      filterCategories(this.categories(), { search: this.search(), status: this.status() }),
      this.sort(),
      this.counts(),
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

  protected readonly hasFilters = computed(() => this.search() !== '' || this.status() !== 'all')

  protected readonly statusOptions: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'Todas' },
    { value: 'active', label: 'Ativas' },
    { value: 'inactive', label: 'Inativas' },
  ]

  constructor() {
    this.load()
  }

  protected load(): void {
    this.state.set('loading')
    this.loadError.set(null)

    forkJoin([this.categoriesApi.getAll(), this.productsApi.getAll()]).subscribe({
      next: ([categories, products]) => {
        this.categories.set(categories)
        this.products.set(products)
        this.state.set('ready')
      },
      error: (err: unknown) => {
        this.loadError.set(apiErrorMessage(err))
        this.state.set('error')
      },
    })
  }

  protected productCount(id: string): ProductCount {
    return this.counts().get(id) ?? NO_PRODUCTS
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
    filters: Partial<{ search: string; status: StatusFilter }>,
    replaceUrl = false,
  ): void {
    const queryParams: Record<string, string | null> = {}
    if (filters.search !== undefined) queryParams['search'] = filters.search || null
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
    this.setFilters({ search: '', status: 'all' })
  }

  // ---- Create ----

  protected openForm(): void {
    if (!this.isAdmin()) return
    this.created.set(null)
    this.formOpen.set(true)
  }

  protected closeForm(): void {
    this.formOpen.set(false)
    this.formError.set(null)
    this.form.reset()
  }

  protected submit(): void {
    if (this.saving() || !this.isAdmin()) return
    if (this.form.invalid) {
      this.form.markAllAsTouched()
      return
    }

    const { name, description } = this.form.getRawValue()
    this.saving.set(true)
    this.formError.set(null)

    this.categoriesApi
      .create({ name: name.trim(), description: description.trim() || null })
      .subscribe({
        next: (category) => {
          this.saving.set(false)
          this.categories.update((list) => [...list, category])
          this.created.set(category.name)
          this.closeForm()
        },
        error: (err: unknown) => {
          this.saving.set(false)
          if (isConflict(err)) {
            // A category with this name already exists: flag the field itself
            const name = this.form.controls.name
            name.setErrors({ conflict: apiErrorMessage(err) })
            name.markAsTouched()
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

  /** Flips the category right away and rolls it back if the API refuses. */
  protected toggleActive(category: Category): void {
    if (this.isPending(category.id)) return

    const activate = !category.isActive
    this.actionError.set(null)
    this.setActive(category.id, activate)
    this.setPending(category.id, true)

    const request = activate
      ? this.categoriesApi.activate(category.id)
      : this.categoriesApi.deactivate(category.id)

    request.subscribe({
      next: () => this.setPending(category.id, false),
      error: (err: unknown) => {
        this.setActive(category.id, !activate)
        this.setPending(category.id, false)
        this.actionError.set(apiErrorMessage(err))
      },
    })
  }

  private setActive(id: string, isActive: boolean): void {
    this.categories.update((list) => list.map((c) => (c.id === id ? { ...c, isActive } : c)))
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
