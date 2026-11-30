import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core'
import {
  type LineCurve,
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraLine,
  MiraLineChart,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

import { AverageLine } from './average-line'
import { CardTooltip } from './card-tooltip'

type Visits = {
  name: string
  uv: number | null
  pv: number
}

const SAMPLE: readonly Visits[] = [
  { name: 'Page A', uv: 4000, pv: 2400 },
  { name: 'Page B', uv: 3000, pv: 1398 },
  { name: 'Page C', uv: 2000, pv: 9800 },
  { name: 'Page D', uv: 2780, pv: -3908 },
  { name: 'Page E', uv: -1890, pv: 4800 },
  { name: 'Page F', uv: 2390, pv: 3800 },
  { name: 'Page G', uv: 3490, pv: 4300 },
]

// About the spread of the sample, below zero as well as above.
function randomValue(): number {
  return Math.round(Math.random() * 14_000) - 4_000
}

@Component({
  selector: 'app-root',
  imports: [
    MiraLineChart,
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    MiraBar,
    AverageLine,
    MiraTooltip,
    CardTooltip,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly visits = signal<readonly Visits[]>(SAMPLE)
  protected readonly showPv = signal(true)
  protected readonly dots = signal(true)
  protected readonly gaps = signal(false)
  protected readonly curve = signal<LineCurve>('linear')
  protected readonly dark = signal(false)
  /** The library's own box, or the playground's card. */
  protected readonly cardTooltip = signal(false)

  /**
   * With gaps on, every third uv goes missing: the line breaks there, and the
   * bar leaves its place empty.
   */
  protected readonly data = computed(() =>
    this.gaps()
      ? this.visits().map((row, index) =>
          index % 3 === 1 ? { ...row, uv: null } : row,
        )
      : this.visits(),
  )

  constructor() {
    const root = inject(DOCUMENT).documentElement

    // The charts take their colors from the page's color scheme.
    effect(() => {
      root.style.colorScheme = this.dark() ? 'dark' : 'light'
    })
  }

  protected randomize(): void {
    this.visits.update((rows) =>
      rows.map((row) => ({ ...row, uv: randomValue(), pv: randomValue() })),
    )
  }
}
