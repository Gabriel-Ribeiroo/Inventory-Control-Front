import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Directive,
  input,
  output,
} from '@angular/core'
import { Icon } from '@/app/shared/icon/icon'

/**
 * Table primitives in the style of shadcn/ui: each piece only adds classes to the native element,
 * so the markup stays a plain <table> and every cell is fully customizable.
 *
 *   <app-table>
 *     <thead appTableHeader><tr appTableRow><th appTableHead>Nome</th></tr></thead>
 *     <tbody appTableBody><tr appTableRow><td appTableCell>...</td></tr></tbody>
 *   </app-table>
 */
@Component({
  selector: 'app-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block w-full overflow-x-auto' },
  template: `<table class="w-full caption-bottom text-sm">
    <ng-content />
  </table>`,
})
export class Table {}

@Directive({
  selector: 'thead[appTableHeader]',
  host: {
    class: 'bg-slate-50/80 [&_tr]:border-b [&_tr]:border-slate-200 [&_tr]:hover:bg-transparent',
  },
})
export class TableHeader {}

@Directive({
  selector: 'tbody[appTableBody]',
  host: { class: '[&_tr:last-child]:border-0' },
})
export class TableBody {}

@Directive({
  selector: 'tfoot[appTableFooter]',
  host: { class: 'border-t border-slate-200 bg-slate-50/80 font-medium [&>tr]:last:border-b-0' },
})
export class TableFooter {}

@Directive({
  selector: 'tr[appTableRow]',
  host: {
    class:
      'border-b border-slate-100 transition-colors hover:bg-slate-50/70 data-[state=selected]:bg-indigo-50/60',
  },
})
export class TableRow {}

@Directive({
  selector: 'th[appTableHead]',
  host: {
    class:
      'h-11 px-4 text-left align-middle text-xs font-semibold tracking-wide whitespace-nowrap text-slate-500 uppercase',
  },
})
export class TableHead {}

@Directive({
  selector: 'td[appTableCell]',
  host: { class: 'px-4 py-3 align-middle whitespace-nowrap text-slate-700' },
})
export class TableCell {}

@Directive({
  selector: 'caption[appTableCaption]',
  host: { class: 'mt-4 text-sm text-slate-500' },
})
export class TableCaption {}

export type SortDirection = 'asc' | 'desc'

/** Clickable header label that shows the current sort direction. Place it inside a th[appTableHead]. */
@Component({
  selector: 'button[appTableSort]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    type: 'button',
    class:
      '-mx-2 inline-flex items-center gap-1 rounded-md px-2 py-1 uppercase transition hover:bg-slate-200/60 hover:text-slate-900',
    '[class.text-slate-900]': 'direction() !== null',
    '[attr.aria-sort]':
      "direction() === 'asc' ? 'ascending' : direction() === 'desc' ? 'descending' : null",
  },
  template: `
    <ng-content />
    <app-icon [name]="icon()" [size]="14" [strokeWidth]="2.2" />
  `,
})
export class TableSort {
  /** Current direction for this column, or null when the table is sorted by another column. */
  readonly direction = input<SortDirection | null>(null)

  protected readonly icon = computed(() => {
    const direction = this.direction()
    if (direction === 'asc') return 'chevron-up'
    if (direction === 'desc') return 'chevron-down'
    return 'chevron-up-down'
  })
}

/** "Mostrando 1–10 de 42" plus previous/next buttons. Pages are 1-based. */
@Component({
  selector: 'app-table-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: {
    class:
      'flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-500 sm:flex-row',
  },
  template: `
    <p>
      @if (total() === 0) {
        Nenhum resultado
      } @else {
        Mostrando <strong class="font-medium text-slate-900">{{ from() }}–{{ to() }}</strong> de
        <strong class="font-medium text-slate-900">{{ total() }}</strong>
      }
    </p>

    <div class="flex items-center gap-2">
      <span class="mr-2">Página {{ page() }} de {{ pageCount() }}</span>
      <button
        type="button"
        class="grid size-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-40"
        aria-label="Página anterior"
        [disabled]="page() <= 1"
        (click)="pageChange.emit(page() - 1)"
      >
        <app-icon name="chevron-left" [size]="16" />
      </button>
      <button
        type="button"
        class="grid size-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-40"
        aria-label="Próxima página"
        [disabled]="page() >= pageCount()"
        (click)="pageChange.emit(page() + 1)"
      >
        <app-icon name="chevron-right" [size]="16" />
      </button>
    </div>
  `,
})
export class TablePagination {
  readonly page = input.required<number>()
  readonly pageSize = input.required<number>()
  readonly total = input.required<number>()
  readonly pageChange = output<number>()

  protected readonly pageCount = computed(() => pageCount(this.total(), this.pageSize()))
  protected readonly from = computed(() => (this.page() - 1) * this.pageSize() + 1)
  protected readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()))
}

/** Number of pages needed for `total` items; at least 1 so "Página 1 de 1" shows on an empty table. */
export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

/** Everything a template needs to build a table, for a single entry in `imports`. */
export const TABLE_IMPORTS = [
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
  TableSort,
  TablePagination,
] as const
