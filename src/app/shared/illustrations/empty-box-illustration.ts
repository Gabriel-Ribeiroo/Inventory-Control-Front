import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Flat illustration of an open box, used on empty states and pages still under construction. */
@Component({
  selector: 'app-empty-box-illustration',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 200 160" class="h-full w-full overflow-visible">
      <circle cx="100" cy="78" r="64" fill="#eef2ff" />
      <ellipse cx="100" cy="146" rx="62" ry="6" fill="#c7d2fe" opacity=".6" />

      <!-- box back flaps -->
      <path d="M58 70l42-16 42 16-42 16z" fill="#a16207" opacity=".35" />
      <path d="M58 70l-16-18 42-14 16 16z" fill="#fcd34d" />
      <path d="M142 70l16-18-42-14-16 16z" fill="#fbbf24" />

      <!-- box body -->
      <path d="M58 70l42 16v58l-42-16z" fill="#f59e0b" />
      <path d="M142 70l-42 16v58l42-16z" fill="#fbbf24" />
      <path d="M100 86v58" stroke="#d97706" stroke-width="2" />

      <!-- front flaps -->
      <path d="M58 70l42 16-14 18-42-16z" fill="#fde68a" />
      <path d="M142 70l-42 16 14 18 42-16z" fill="#fcd34d" />

      <!-- sparkles -->
      <g class="animate-float [transform-box:fill-box]">
        <path d="M100 14l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#818cf8" />
      </g>
      <g class="animate-float-slow [transform-box:fill-box]">
        <path d="M156 36l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#34d399" />
        <path d="M40 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fb7185" />
      </g>
    </svg>
  `,
})
export class EmptyBoxIllustration {}
