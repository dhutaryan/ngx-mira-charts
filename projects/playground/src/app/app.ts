import { NgTemplateOutlet } from '@angular/common'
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
  type LegendPosition,
  type LineCurve,
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraLegend,
  MiraLegendItemContent,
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

// Where the line chart's legend goes: at an edge of the chart, or above it,
// through `[for]`, where its position picks only its layout.
type LegendPlace = {
  readonly label: string
  readonly position: LegendPosition
  readonly outside: boolean
}

const LEGEND_PLACES: readonly LegendPlace[] = [
  { label: 'bottom', position: 'bottom', outside: false },
  { label: 'right', position: 'right', outside: false },
  { label: 'top', position: 'top', outside: false },
  { label: 'left', position: 'left', outside: false },
  { label: 'above the chart, in rows', position: 'bottom', outside: true },
  { label: 'above the chart, in a column', position: 'right', outside: true },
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
    MiraLegend,
    MiraLegendItemContent,
    NgTemplateOutlet,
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
   * Whether uv is hidden, in both charts: bound both ways, so a click on its
   * item in either legend hides it in the other one too, and shows here. The
   * average of uv goes with it.
   */
  protected readonly uvHidden = signal(false)
  /** Where the line chart's legend goes: an index into the places. */
  protected readonly legendPlaceIndex = signal(0)
  /** The bar chart's legend with its own items, or with the app's chips. */
  protected readonly chips = signal(false)
  /** The size of the legends' and the tooltips' text. */
  protected readonly fontSize = signal('0.75rem')
  /** The page running left to right, or right to left. */
  protected readonly rtl = signal(false)

  protected readonly legendPlace = computed(
    () => LEGEND_PLACES[this.legendPlaceIndex()],
  )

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

  protected nextLegendPlace(): void {
    this.legendPlaceIndex.update((index) => (index + 1) % LEGEND_PLACES.length)
  }

  protected randomize(): void {
    this.visits.update((rows) =>
      rows.map((row) => ({ ...row, uv: randomValue(), pv: randomValue() })),
    )
  }
}
