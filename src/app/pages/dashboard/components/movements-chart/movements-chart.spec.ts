import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DashboardData, DailyMovement } from '../../../../core/data/dashboard-data';
import { MovementsChart } from './movements-chart';

describe('MovementsChart', () => {
  it('renders a pair of bars for each day, labelled with its quantities', async () => {
    const weeklyMovements = signal<DailyMovement[]>([
      { day: 'Seg', inputs: 40, outputs: 20 },
      { day: 'Ter', inputs: 10, outputs: 30 },
    ]);

    await TestBed.configureTestingModule({
      imports: [MovementsChart],
      providers: [{ provide: DashboardData, useValue: { weeklyMovements } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(MovementsChart);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Seg');
    expect(element.textContent).toContain('Ter');

    const titles = [...element.querySelectorAll('[title]')].map((bar) => bar.getAttribute('title'));
    expect(titles).toEqual(['40 entradas', '20 saídas', '10 entradas', '30 saídas']);
  });
});
