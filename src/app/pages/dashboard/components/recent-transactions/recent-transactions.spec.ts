import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DashboardData } from '../../../../core/data/dashboard-data';
import { TransactionDetails, TransactionType } from '../../../../core/models';
import { RecentTransactions } from './recent-transactions';

function transaction(
  type: TransactionType,
  quantity: number,
  description: string | null,
): TransactionDetails {
  return {
    productName: 'Parafuso 8mm',
    username: 'Maria',
    transaction: {
      id: `t-${type}`,
      productId: 'p-1',
      userId: 'u-1',
      type,
      quantity,
      description,
      createdAt: '2026-11-20T10:00:00Z',
    },
  };
}

describe('RecentTransactions', () => {
  async function render(transactions: TransactionDetails[]) {
    await TestBed.configureTestingModule({
      imports: [RecentTransactions],
      providers: [
        provideRouter([]),
        { provide: DashboardData, useValue: { recentTransactions: signal(transactions) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(RecentTransactions);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows inputs with a plus sign and outputs with a minus sign', async () => {
    const element = await render([
      transaction(TransactionType.Input, 24, null),
      transaction(TransactionType.Output, 16, null),
    ]);

    const [input, output] = element.querySelectorAll('li');
    expect(input.textContent).toContain('Entrada');
    expect(input.textContent).toContain('+24');
    expect(output.textContent).toContain('Saída');
    expect(output.textContent).toContain('−16');
  });

  it('shows the description only when there is one', async () => {
    const element = await render([
      transaction(TransactionType.Input, 1, 'Pedido fornecedor'),
      transaction(TransactionType.Output, 1, null),
    ]);

    const [withDescription, withoutDescription] = element.querySelectorAll('li');
    expect(withDescription.textContent).toContain('· Pedido fornecedor');
    expect(withoutDescription.textContent!.replace(/\s+/g, ' ')).not.toMatch(/\d{2}:\d{2} ·/);
  });
});
