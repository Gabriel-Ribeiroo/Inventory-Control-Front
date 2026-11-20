import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardData } from '../../../../core/data/dashboard-data';
import { TransactionType } from '../../../../core/models';
import { Icon } from '../../../../shared/icon/icon';

@Component({
  selector: 'app-recent-transactions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, Icon],
  templateUrl: './recent-transactions.html',
  host: { class: 'block rounded-2xl border border-slate-200/80 bg-white' },
})
export class RecentTransactions {
  protected readonly recent = inject(DashboardData).recentTransactions;
  protected readonly TransactionType = TransactionType;
}
