import { ChangeDetectionStrategy, Component } from '@angular/core'

import { Heading } from './components/heading/heading'
import { Hero } from './components/hero/hero'
import { LowStock } from './components/low-stock/low-stock'
import { MovementsChart } from './components/movements-chart/movements-chart';
import { RecentTransactions } from './components/recent-transactions/recent-transactions';
import { Stats } from './components/stats/stats'

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Heading, Hero, Stats, MovementsChart, LowStock, RecentTransactions],
  templateUrl: './dashboard.html',
})
export class Dashboard {}
