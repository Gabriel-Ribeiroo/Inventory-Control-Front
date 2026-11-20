import { ChangeDetectionStrategy, Component } from '@angular/core'

/** Flat illustration of a stock shelf with boxes, used on the dashboard hero and the login page. */
@Component({
  selector: 'app-warehouse-illustration',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 320 240" class="h-full w-full overflow-visible">
      <ellipse cx="160" cy="220" rx="140" ry="10" fill="#1e1b4b" opacity=".18" />

      <!-- shelf -->
      <rect x="58" y="36" width="8" height="184" rx="3" fill="#e0e7ff" />
      <rect x="254" y="36" width="8" height="184" rx="3" fill="#e0e7ff" />
      <rect x="58" y="98" width="204" height="6" rx="3" fill="#e0e7ff" />
      <rect x="58" y="158" width="204" height="6" rx="3" fill="#e0e7ff" />
      <rect x="58" y="212" width="204" height="8" rx="3" fill="#c7d2fe" />

      <!-- top row -->
      <rect x="76" y="62" width="42" height="36" rx="4" fill="#fbbf24" />
      <rect x="93" y="62" width="8" height="36" fill="#f59e0b" />
      <rect x="124" y="72" width="30" height="26" rx="4" fill="#34d399" />
      <rect x="135" y="72" width="8" height="10" fill="#10b981" />
      <rect x="194" y="56" width="48" height="42" rx="4" fill="#fb7185" />
      <rect x="214" y="56" width="8" height="42" fill="#f43f5e" />

      <!-- middle row -->
      <rect x="80" y="126" width="54" height="32" rx="4" fill="#60a5fa" />
      <rect x="103" y="126" width="8" height="32" fill="#3b82f6" />
      <rect x="140" y="116" width="36" height="42" rx="4" fill="#fde68a" />
      <rect x="154" y="116" width="8" height="42" fill="#fbbf24" />
      <rect x="186" y="132" width="28" height="26" rx="4" fill="#c4b5fd" />
      <rect x="222" y="140" width="20" height="18" rx="3" fill="#34d399" />

      <!-- bottom row -->
      <rect x="96" y="178" width="46" height="34" rx="4" fill="#34d399" />
      <rect x="115" y="178" width="8" height="34" fill="#10b981" />
      <rect x="166" y="170" width="58" height="42" rx="4" fill="#fb7185" />
      <rect x="191" y="170" width="8" height="42" fill="#f43f5e" />

      <!-- plant -->
      <path d="M30 196c-10-14-6-30 4-36 2 12 2 24-4 36z" fill="#34d399" />
      <path d="M34 198c4-18 16-26 26-24-4 12-12 20-26 24z" fill="#10b981" />
      <path d="M22 194h24l-3 24H25z" fill="#fb923c" />

      <!-- floating boxes -->
      <g class="animate-float [transform-box:fill-box]">
        <rect
          x="270"
          y="22"
          width="30"
          height="30"
          rx="5"
          fill="#fde68a"
          transform="rotate(12 285 37)"
        />
        <rect x="282" y="22" width="6" height="30" fill="#fbbf24" transform="rotate(12 285 37)" />
      </g>
      <g class="animate-float-slow [transform-box:fill-box]">
        <rect
          x="14"
          y="70"
          width="22"
          height="22"
          rx="4"
          fill="#a5b4fc"
          transform="rotate(-10 25 81)"
        />
      </g>
      <circle cx="44" cy="30" r="4" fill="#fde68a" class="animate-float" />
      <circle cx="300" cy="120" r="3" fill="#a5b4fc" class="animate-float-slow" />
    </svg>
  `,
})
export class WarehouseIllustration {}
