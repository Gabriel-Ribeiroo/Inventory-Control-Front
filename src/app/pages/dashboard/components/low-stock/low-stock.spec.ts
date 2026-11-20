import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DashboardData } from '../../../../core/data/dashboard-data';
import { Product } from '../../../../core/models';
import { LowStock } from './low-stock';

describe('LowStock', () => {
  it('lists each product with its current and minimum stock', async () => {
    const lowStock = signal([
      { id: 'p-1', name: 'Parafuso 8mm', currentStock: 4, minimumStock: 20 },
      { id: 'p-2', name: 'Fita isolante', currentStock: 7, minimumStock: 15 },
    ] as Product[]);

    await TestBed.configureTestingModule({
      imports: [LowStock],
      providers: [{ provide: DashboardData, useValue: { lowStock } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(LowStock);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    const [first, second] = [...element.querySelectorAll('li')].map((li) =>
      li.textContent!.replace(/\s+/g, ' '),
    );
    expect(first).toContain('Parafuso 8mm');
    expect(first).toContain('4 / 20');
    expect(second).toContain('Fita isolante');
    expect(second).toContain('7 / 15');

    // Count badge next to the title.
    expect(element.querySelector('h3 + span')?.textContent?.trim()).toBe('2');
  });
});
