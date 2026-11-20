import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Accent, DashboardData } from '../../../../core/data/dashboard-data';
import { Icon } from '../../../../shared/icon/icon';

@Component({
  selector: 'app-stats',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, Icon],
  templateUrl: './stats.html',
  host: { class: 'grid gap-4 sm:grid-cols-2 xl:grid-cols-4' },
})
export class Stats {
  protected readonly stats = inject(DashboardData).stats;

  protected readonly accentClasses: Record<Accent, string> = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };
}
