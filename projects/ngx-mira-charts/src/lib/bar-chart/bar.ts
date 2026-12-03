import {
  ChangeDetectionStrategy,
  Component,
  type Signal,
  computed,
  forwardRef,
  inject,
  input,
} from '@angular/core'

import { MiraCartesianContext } from '../core/cartesian/cartesian-context'
import { MiraChartLayer, MiraLayerContent } from '../core/chart-layer'
import { type LegendIcon, MiraSeries } from '../core/series'

// The room the bars leave on each side of their band, as a share of the band.
const CATEGORY_GAP = 0.1
// The room between two bars of a band, in px.
const BAR_GAP = 4

// Where a bar goes in its band: its offset from the band's start, and its
// width, in px.
type Slot = {
  readonly offset: number
  readonly width: number
}

/**
 * A series of bars: a bar for each datum of the chart's data, from zero to
 * the datum's value under `dataKey`, up for a value above zero and down for
 * one below. Write one per key: the bars of several share each band, side by
 * side in the order they're written, and a hidden one leaves its room to the
 * others. Bars with the same `stackId` share one place in the band instead:
 * each rests on the end of the last bar before it on its side of zero. A
 * datum with no number under the key has no bar. It goes in a chart with a
 * band per datum, such as `<mira-bar-chart>`.
 *
 * @example
 * ```html
 * <mira-bar dataKey="solar" fill="#d97706" />
 * <mira-bar dataKey="usage" fill="#3b82f6" />
 * ```
 */
@Component({
  selector: 'mira-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => MiraBar) },
    { provide: MiraSeries, useExisting: forwardRef(() => MiraBar) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g class="mira-bar" [attr.fill]="color()">
        @for (bar of bars(); track bar.index) {
          <svg:rect
            [attr.x]="bar.x"
            [attr.y]="bar.y"
            [attr.width]="bar.width"
            [attr.height]="bar.height"
          />
        }
      </svg:g>
    </ng-template>
  `,
})
export class MiraBar extends MiraSeries {
  /**
   * The color of the bars. Unset, they take one from the chart's palette.
   */
  readonly fill = input<string>()
  /** The bars' own color, their `fill`. */
  override readonly ownColor: Signal<string | undefined> = this.fill

  /** The bars' color: their `fill`, or the one the palette gives them. */
  override readonly color: Signal<string> = computed(
    () => this.fill() || (this.#chart.palette().get(this) ?? ''),
  )

  /** A square marks the bars in the legend. */
  override readonly legendIcon: LegendIcon = 'square'

  // A rect per datum with a value: at the bar's place in the datum's band,
  // and from where the value rests to where it ends, whichever way that goes.
  protected readonly bars = computed(() => {
    const spans = this.#chart.spans().get(this) ?? []
    const xs = this.#chart.xPositions()
    const y = this.#chart.yScale()
    const { offset, width } = this.#slot()
    // The bar's left edge, from the middle of its band.
    const fromMiddle = offset - this.#bandwidth() / 2

    return spans.flatMap((span, index) => {
      if (span === null || span.value === null) return []

      const start = y(span.start)
      const end = y(span.end)

      return {
        index,
        x: xs[index] + fromMiddle,
        y: Math.min(start, end),
        width,
        height: Math.abs(end - start),
      }
    })
  })

  // The nearest chart: a bar in a line chart throws, even with a bar chart
  // further out.
  readonly #chart = inject(MiraCartesianContext)
  readonly #bandwidth = bandwidthOf(this.#chart)

  // The bar's place in each band. A stack takes one place, and a bar without
  // a stack one of its own, side by side in the order their first bars are
  // written. Hidden bars count toward that order, so a place stays where it
  // is as bars are hidden; but only the places with a bar shown share the
  // band.
  readonly #slot = computed(() => {
    const places = new Set(this.#chart.series().filter(isBar).map(placeOf))
    const shown = new Set(
      this.#chart.visibleSeries().filter(isBar).map(placeOf),
    )
    const sharing = [...places].filter((place) => shown.has(place))

    return slotOf(
      sharing.indexOf(placeOf(this)),
      sharing.length,
      this.#bandwidth(),
    )
  })
}

// Outside the class on purpose: a class that names itself in its own body
// gets an alias assigned at the top of the built module, which bundlers keep,
// and then every app ships the bar, with bars or without.
function isBar(series: MiraSeries): series is MiraBar {
  return series instanceof MiraBar
}

// What a bar's place in the band goes by: its stack, or the bar itself.
function placeOf(bar: MiraBar): string | MiraBar {
  return bar.stackId() ?? bar
}

// The width of the chart's bands. A chart of points has none, and a bar there
// has nowhere to go.
function bandwidthOf(chart: MiraCartesianContext): Signal<number> {
  if (!chart.xBandwidth) {
    throw new Error(
      '<mira-bar> must be inside a chart with bands, such as <mira-bar-chart>.',
    )
  }

  return chart.xBandwidth
}

// Where the bar at `rank`, of `count` side by side, goes in a band: the bars
// share what the gaps leave. A gap is never wider than a bar, so in a narrow
// band the two shrink together, and a narrower band never has wider bars.
function slotOf(rank: number, count: number, bandwidth: number): Slot {
  const room = bandwidth * (1 - 2 * CATEGORY_GAP)
  const gap = Math.min(BAR_GAP, room / (2 * count - 1))
  const width = (room - (count - 1) * gap) / count

  return { offset: bandwidth * CATEGORY_GAP + rank * (width + gap), width }
}
