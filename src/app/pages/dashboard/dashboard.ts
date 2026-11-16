import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Accent, DashboardData } from '../../core/data/dashboard-data';
import { Product, TransactionType } from '../../core/models';
import { Icon } from '../../shared/icon/icon';
import { WarehouseIllustration } from '../../shared/illustrations/warehouse-illustration';

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, DecimalPipe, Icon, WarehouseIllustration],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly data = inject(DashboardData);

  protected readonly TransactionType = TransactionType;
  protected readonly today = new Date();

  protected readonly stats = this.data.stats;
  protected readonly weekly = this.data.weeklyMovements;
  protected readonly lowStock = this.data.lowStock;
  protected readonly recent = this.data.recentTransactions;

  protected readonly chartMax = computed(() =>
    Math.max(1, ...this.weekly().flatMap((d) => [d.inputs, d.outputs])),
  );

  protected readonly weekTotals = computed(() =>
    this.weekly().reduce(
      (totals, d) => ({ inputs: totals.inputs + d.inputs, outputs: totals.outputs + d.outputs }),
      { inputs: 0, outputs: 0 },
    ),
  );

  protected readonly accentClasses: Record<Accent, string> = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };

  protected barHeight(value: number): number {
    return Math.round((value / this.chartMax()) * 100);
  }

  protected stockPercent(product: Product): number {
    return Math.min(100, Math.round((product.currentStock / product.minimumStock) * 100));
  }
}
