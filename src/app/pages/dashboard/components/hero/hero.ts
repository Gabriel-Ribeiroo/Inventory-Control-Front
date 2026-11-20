import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardData } from '../../../../core/data/dashboard-data';
import { Icon } from '../../../../shared/icon/icon';
import { WarehouseIllustration } from '../../../../shared/illustrations/warehouse-illustration';
import { sumMovements } from '../../dashboard.utils';

@Component({
  selector: 'app-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, WarehouseIllustration],
  templateUrl: './hero.html',
  host: {
    class:
      'relative block overflow-hidden rounded-3xl bg-linear-to-br from-indigo-600 via-indigo-500 to-violet-500 p-6 text-white shadow-xl shadow-indigo-500/20 sm:p-8',
  },
})
export class Hero {
  private readonly data = inject(DashboardData);

  protected readonly lowStock = this.data.lowStock;

  protected readonly weekTotals = computed(() => sumMovements(this.data.weeklyMovements()));
}
