import { DatePipe, DecimalPipe } from '@angular/common'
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
import { toSignal } from '@angular/core/rxjs-interop'
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { forkJoin, Observable, of, startWith, Subscription } from 'rxjs'
import { apiErrorMessage } from '@/app/core/http-error'
import { Product, TransactionDetails, TransactionType } from '@/app/core/models'
import { ProductsService } from '@/app/core/services/products/products.service'
import { TransactionsService } from '@/app/core/services/transactions/transactions.service'
import { nextSort } from '@/app/pages/products/products.utils'
import { Icon, IconName } from '@/app/shared/icon/icon'
import { pageCount, SortDirection, TABLE_IMPORTS } from '@/app/shared/components/table/table'
import {
  filterMovements,
  insufficientStockError,
  MovementSort,
  MovementSortKey,
  parseType,
  sortMovements,
  stockAfter,
  summarizeMovements,
  TypeFilter,
  typeQuery,
} from './movements.utils'

type LoadState = 'loading' | 'error' | 'ready'

interface SummaryCard {
  label: string
  value: number
  icon: IconName
  classes: string
}

export const PAGE_SIZE = 10

/** Same limit as Lib.Validators.TransactionValidator on the back-end. */
export const DESCRIPTION_MAX = 200

function quantityValidator(control: AbstractControl<number | null>): ValidationErrors | null {
  const value = control.value
  if (value === null) return null // left to Validators.required
  if (!Number.isInteger(value)) return { quantity: 'Informe um número inteiro.' }
  if (value <= 0) return { quantity: 'A quantidade deve ser maior que zero.' }
  return null
}

@Component({
  selector: 'app-movements',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, Icon, ...TABLE_IMPORTS],
  templateUrl: './movements.html',
})
export class Movements {
  private readonly transactionsApi = inject(TransactionsService)
  private readonly productsApi = inject(ProductsService)
  private readonly router = inject(Router)
  private readonly route = inject(ActivatedRoute)

  protected readonly TransactionType = TransactionType

  protected readonly state = signal<LoadState>('loading')
  protected readonly loadError = signal<string | null>(null)
  private request?: Subscription

  protected readonly movements = signal<TransactionDetails[]>([])
  protected readonly products = signal<Product[]>([])
  /** The back-end refuses movements on inactive products. */
  protected readonly activeProducts = computed(() =>
    this.products()
      .filter((p) => p.isActive)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })),
  )
  /**
   * Every product, for the filter (includes inactive ones). Not taken from the history, which the
   * back-end already filtered by type, so the options don't change with it.
   */
  protected readonly productOptions = computed(() =>
    this.products()
      .map(({ id, name }) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })),
  )

  // ---- Create form (any signed-in user) ----
  protected readonly formOpen = signal(false)
  protected readonly saving = signal(false)
  protected readonly formError = signal<string | null>(null)
  /** The last movement registered, for the confirmation banner. */
  protected readonly created = signal<TransactionDetails | null>(null)
  protected readonly descriptionMax = DESCRIPTION_MAX

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      productId: ['', Validators.required],
      type: [TransactionType.Input, Validators.required],
      quantity: [null as number | null, [Validators.required, quantityValidator]],
      description: ['', Validators.maxLength(DESCRIPTION_MAX)],
    },
    { validators: (group) => this.stockValidator(group) },
  )

  protected readonly typeChoices: {
    value: TransactionType
    label: string
    hint: string
    icon: IconName
  }[] = [
    {
      value: TransactionType.Input,
      label: 'Entrada',
      hint: 'Compra, devolução ou ajuste para mais',
      icon: 'arrow-in',
    },
    {
      value: TransactionType.Output,
      label: 'Saída',
      hint: 'Venda, uso, perda ou ajuste para menos',
      icon: 'arrow-out',
    },
  ]

  protected readonly formValue = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  )
  protected readonly selectedProduct = computed(() => {
    const id = this.formValue().productId
    return this.products().find((p) => p.id === id) ?? null
  })
  /** Stock after the movement being typed, or null while the quantity is not a valid number. */
  protected readonly preview = computed(() => {
    const product = this.selectedProduct()
    const { type, quantity } = this.formValue()
    if (!product || type === undefined || !quantity || quantity <= 0) return null
    return stockAfter(product, type, quantity)
  })

  // Filters live in the query string (bound by withComponentInputBinding), so they survive a reload
  // and can be shared as a link. Change them through setFilters(), never directly.
  readonly search = input('', { transform: (v: string | undefined) => v ?? '' })
  readonly type = input<TypeFilter, string | undefined>('all', {
    transform: parseType,
  })
  readonly productId = input('', {
    alias: 'product',
    transform: (v: string | undefined) => v ?? '',
  })

  protected readonly sort = signal<MovementSort>({ key: 'date', direction: 'desc' })
  /** Goes back to the first page whenever a filter or the sort changes. */
  protected readonly page = linkedSignal({
    source: () => [this.search(), this.type(), this.productId(), this.sort()],
    computation: () => 1,
  })
  protected readonly pageSize = PAGE_SIZE

  protected readonly filtered = computed(() =>
    sortMovements(
      filterMovements(this.movements(), {
        search: this.search(),
        productId: this.productId(),
      }),
      this.sort(),
    ),
  )

  protected readonly currentPage = computed(() =>
    Math.min(this.page(), pageCount(this.filtered().length, PAGE_SIZE)),
  )

  protected readonly rows = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE
    return this.filtered().slice(start, start + PAGE_SIZE)
  })

  protected readonly hasFilters = computed(
    () => this.search() !== '' || this.type() !== 'all' || this.productId() !== '',
  )

  /** The cards follow the filters, so picking a product or a type shows its own totals. */
  protected readonly summaryCards = computed<SummaryCard[]>(() => {
    const s = summarizeMovements(this.filtered())
    return [
      {
        label: 'Movimentações',
        value: s.total,
        icon: 'swap',
        classes: 'bg-indigo-50 text-indigo-600',
      },
      {
        label: 'Unidades que entraram',
        value: s.inputs,
        icon: 'arrow-in',
        classes: 'bg-emerald-50 text-emerald-600',
      },
      {
        label: 'Unidades que saíram',
        value: s.outputs,
        icon: 'arrow-out',
        classes: 'bg-amber-50 text-amber-600',
      },
      {
        label: 'Registradas hoje',
        value: s.today,
        icon: 'trending',
        classes: 'bg-sky-50 text-sky-600',
      },
    ]
  })

  protected readonly typeOptions: { value: TypeFilter; label: string }[] = [
    { value: 'all', label: 'Todas' },
    { value: 'input', label: 'Entradas' },
    { value: 'output', label: 'Saídas' },
  ]

  constructor() {
    // The type is filtered by the back-end, so changing it fetches the history again
    effect(() => {
      const type = typeQuery(this.type())
      // Products only need fetching once; the retry button reloads them too
      untracked(() => this.fetch(type, this.products().length === 0))
    })
  }

  protected load(): void {
    this.fetch(typeQuery(this.type()), true)
  }

  private fetch(type: TransactionType | undefined, withProducts: boolean): void {
    // Drop a request still in flight so a slower, older response can't overwrite the newer one
    this.request?.unsubscribe()
    this.state.set('loading')
    this.loadError.set(null)

    const products$: Observable<Product[]> = withProducts
      ? this.productsApi.getAll()
      : of(this.products())

    this.request = forkJoin([this.transactionsApi.getAll(type), products$]).subscribe({
      next: ([movements, products]) => {
        this.movements.set(movements)
        this.products.set(products)
        this.state.set('ready')
        // A stock refreshed from the API may change whether the typed output fits
        this.form.updateValueAndValidity()
      },
      error: (err: unknown) => {
        this.loadError.set(apiErrorMessage(err))
        this.state.set('error')
      },
    })
  }

  protected sortDirection(key: MovementSortKey): SortDirection | null {
    const sort = this.sort()
    return sort.key === key ? sort.direction : null
  }

  protected sortBy(key: MovementSortKey): void {
    this.sort.update((current) =>
      // Dates and quantities read best biggest first when the column is picked
      current.key !== key && (key === 'date' || key === 'quantity')
        ? { key, direction: 'desc' }
        : nextSort(current, key),
    )
  }

  /** Writes the filters to the query string; default values are removed from the URL. */
  protected setFilters(
    filters: Partial<{ search: string; type: TypeFilter; productId: string }>,
    replaceUrl = false,
  ): void {
    const queryParams: Record<string, string | null> = {}
    if (filters.search !== undefined) queryParams['search'] = filters.search || null
    if (filters.type !== undefined)
      queryParams['type'] = filters.type === 'all' ? null : filters.type
    if (filters.productId !== undefined) queryParams['product'] = filters.productId || null

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl,
    })
  }

  protected clearFilters(): void {
    this.setFilters({ search: '', type: 'all', productId: '' })
  }

  // ---- Create ----

  protected openForm(type: TransactionType = TransactionType.Input): void {
    this.created.set(null)
    this.form.controls.type.setValue(type)
    // Start with the product being filtered, when there is one and it accepts movements
    const filtered = this.productId()
    if (filtered && this.activeProducts().some((p) => p.id === filtered))
      this.form.controls.productId.setValue(filtered)
    this.formOpen.set(true)
  }

  protected closeForm(): void {
    this.formOpen.set(false)
    this.formError.set(null)
    this.form.reset()
  }

  protected setType(type: TransactionType): void {
    this.form.controls.type.setValue(type)
  }

  /** First error message of a control, shown only after the user touched it. */
  protected fieldError(name: 'productId' | 'quantity' | 'description'): string | null {
    const control = this.form.controls[name]
    if (!control.touched) return null
    const errors = control.errors ?? {}
    if (name === 'productId' && errors['required']) return 'Selecione um produto.'
    if (name === 'quantity') {
      if (errors['required']) return 'Informe a quantidade.'
      if (errors['quantity']) return errors['quantity'] as string
      return (this.form.errors?.['stock'] as string | undefined) ?? null
    }
    if (name === 'description' && errors['maxlength'])
      return `A observação deve ter no máximo ${DESCRIPTION_MAX} caracteres.`
    return null
  }

  protected submit(): void {
    if (this.saving()) return
    if (this.form.invalid) {
      this.form.markAllAsTouched()
      return
    }

    const { productId, type, quantity, description } = this.form.getRawValue()
    this.saving.set(true)
    this.formError.set(null)

    this.transactionsApi
      .create({ productId, type, quantity: quantity!, description: description.trim() || null })
      .subscribe({
        next: (movement) => {
          this.saving.set(false)
          // Only list it when it matches the type the history was fetched with
          const listed = typeQuery(this.type())
          if (!listed || listed === movement.transaction.type)
            this.movements.update((list) => [movement, ...list])
          // The back-end already moved the stock; mirror it so the next movement validates against it
          this.products.update((list) =>
            list.map((p) =>
              p.id === productId ? { ...p, currentStock: stockAfter(p, type, quantity!) } : p,
            ),
          )
          this.created.set(movement)
          this.closeForm()
        },
        error: (err: unknown) => {
          this.saving.set(false)
          this.formError.set(apiErrorMessage(err))
        },
      })
  }

  /** An output can't take more than the product has (the back-end answers 409 otherwise). */
  private stockValidator(group: AbstractControl): ValidationErrors | null {
    const { productId, type, quantity } = group.value as {
      productId?: string
      type?: TransactionType
      quantity?: number | null
    }
    const product = this.products().find((p) => p.id === productId)
    if (!product || type === undefined || !quantity) return null
    const message = insufficientStockError(product, type, quantity)
    return message ? { stock: message } : null
  }
}
