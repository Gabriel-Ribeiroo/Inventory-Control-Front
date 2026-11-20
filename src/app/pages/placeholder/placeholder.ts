import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { RouterLink } from '@angular/router'
import { Icon } from '@/app/shared/icon/icon'
import { EmptyBoxIllustration } from '@/app/shared/illustrations/empty-box-illustration'

/** Temporary page for sections that are not built yet. Heading and description come from the route data. */
@Component({
  selector: 'app-placeholder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, EmptyBoxIllustration],
  template: `
    <div class="animate-fade-up">
      <h1 class="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
        {{ heading() }}
      </h1>

      <div
        class="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center"
      >
        <app-empty-box-illustration class="h-44 w-56" />
        <h2 class="mt-6 text-lg font-semibold text-slate-900">Em construção</h2>
        <p class="mt-2 max-w-md text-sm text-slate-500">{{ description() }}</p>
        <a
          routerLink="/dashboard"
          class="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100"
        >
          <app-icon name="grid" [size]="16" /> Voltar ao dashboard
        </a>
      </div>
    </div>
  `,
})
export class Placeholder {
  readonly heading = input('')
  readonly description = input('')
}
