import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DashboardData, DailyMovement } from '../../../../core/data/dashboard-data';
import { Product } from '../../../../core/models';
import { Hero } from './hero';

describe('Hero', () => {
  const weeklyMovements = signal<DailyMovement[]>([
    { day: 'Seg', inputs: 10, outputs: 3 },
    { day: 'Ter', inputs: 5, outputs: 7 },
  ]);
  const lowStock = signal([{ id: 'p-1' }, { id: 'p-2' }] as Product[]);

  async function render() {
    await TestBed.configureTestingModule({
      imports: [Hero],
      providers: [
        provideRouter([]),
        // Replace the real data source with fixed values, so the test does not depend on the mock data.
        { provide: DashboardData, useValue: { weeklyMovements, lowStock } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(Hero);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('summarizes the week totals and the low stock count', async () => {
    const element = await render();
    const text = element.textContent!.replace(/\s+/g, ' ');

    expect(text).toContain('Foram 15 entradas e 10 saídas');
    expect(text).toContain('Fique de olho nos 2 produtos');
  });

  it('links to the products and transactions pages', async () => {
    const element = await render();

    const hrefs = [...element.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/produtos', '/movimentacoes']);
  });
});
