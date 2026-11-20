import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Heading } from './heading';

describe('Heading', () => {
  async function render() {
    await TestBed.configureTestingModule({
      imports: [Heading],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(Heading);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('greets the user', async () => {
    const element = await render();

    expect(element.querySelector('h1')?.textContent).toContain('Olá, Admin');
  });

  it('links the "Nova movimentação" button to the transactions page', async () => {
    const element = await render();

    const link = element.querySelector('a');
    expect(link?.textContent).toContain('Nova movimentação');
    expect(link?.getAttribute('href')).toBe('/movimentacoes');
  });
});
