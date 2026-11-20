import { ChangeDetectionStrategy, Component, inject } from '@angular/core'
import { DashboardData } from '@/app/core/data/dashboard-data'
import { isCriticalStock, stockPercent } from '@/app/pages/dashboard/dashboard.utils'

@Component({
  selector: 'app-low-stock',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './low-stock.html',
  host: { class: 'block rounded-2xl border border-slate-200/80 bg-white p-6' },
})
export class LowStock {
  protected readonly lowStock = inject(DashboardData).lowStock

  protected readonly stockPercent = stockPercent
  protected readonly isCriticalStock = isCriticalStock
}
