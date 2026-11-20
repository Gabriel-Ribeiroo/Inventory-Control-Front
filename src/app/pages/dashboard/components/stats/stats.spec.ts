import { registerLocaleData } from '@angular/common'
import localePt from '@angular/common/locales/pt'
import { LOCALE_ID, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { DashboardData, StatCard } from '@/app/core/data/dashboard-data'
import { Stats } from './stats'

describe('Stats', () => {
  beforeAll(() => registerLocaleData(localePt))

  it('renders one card per stat, with the value formatted for pt-BR', async () => {
    const stats = signal<StatCard[]>([
      {
        label: 'Produtos ativos',
        value: 1234,
        hint: '+6 este mês',
        icon: 'package',
        accent: 'indigo',
      },
      { label: 'Categorias', value: 14, hint: '2 novas', icon: 'tag', accent: 'emerald' },
    ])

    await TestBed.configureTestingModule({
      imports: [Stats],
      providers: [
        { provide: DashboardData, useValue: { stats } },
        { provide: LOCALE_ID, useValue: 'pt-BR' },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(Stats)
    await fixture.whenStable()
    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll('article')

    expect(cards).toHaveLength(2)
    expect(cards[0].textContent).toContain('1.234')
    expect(cards[0].textContent).toContain('Produtos ativos')
    expect(cards[0].textContent).toContain('+6 este mês')
  })
})
