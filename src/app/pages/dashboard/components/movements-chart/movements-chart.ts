import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DashboardData } from '../../../../core/data/dashboard-data';
import { barHeight, chartMax } from '../../dashboard.utils';

@Component({
  selector: 'app-movements-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './movements-chart.html',
  host: { class: 'block rounded-2xl border border-slate-200/80 bg-white p-6' },
})
export class MovementsChart {
  protected readonly weekly = inject(DashboardData).weeklyMovements;

  private readonly chartMax = computed(() => chartMax(this.weekly()));

  protected barHeight(value: number): number {
    return barHeight(value, this.chartMax());
  }
}
