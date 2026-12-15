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
import { EnterOnce } from '../core/enter-once'
import { injectMoving } from '../core/inject-moving'
import { type LegendIcon, MiraSeries } from '../core/series'
import { placeWithin } from '../core/utils/scale'
import { pointsBetween, pointsStayPut } from '../core/utils/tween'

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

// A datum's bar, in px within the chart's svg, along the axis of the bands
// and the axis of the values: where it starts in its band, `x`, where its
// value ends, `y`, where it rests, `base`, and how thick it is, `width`. As
// the chart draws it: its left edge, its top or bottom, and its width; in a
// horizontal chart, where it lies across, the same turned over: its top
// edge, its right or left end, and its height. Moved as one, either way.
type BarPoint = {
  readonly x: number
  readonly y: number
  readonly base: number
  readonly width: number
}

/**
 * A series of bars: a bar for each datum of the chart's data, from zero to
 * the datum's value under `dataKey`, up for a value above zero and down for
 * one below. Write one per key: the bars of several share each band, side by
 * side in the order they're written, and a hidden one leaves its room to the
 * others. Bars with the same `stackId`, measured on the same side, share one
 * place in the band instead: each rests on the end of the last bar before it
 * on its side of zero. A datum with no number under the key has no bar. A
 * value past an end the axis is given has a bar up to that end, and where the
 * axis leaves zero out, the bars start at the end nearest to it: their lengths
 * then don't compare. It goes in a chart with a band per datum, such as
 * `<mira-bar-chart>`.
 *
 * In a horizontal bar chart, the bars lie across: from zero to the right for
 * a value above it and to the left for one below, the bars of several one
 * under the other in each band, the first at its top, and a stack running
 * from zero outward, each bar on the end of the one before it.
 *
 * As it comes into the chart, on the first render, as its series is added or
 * shown again, and as its datum comes or gets a value after none, a bar
 * grows out of zero: the bars of a stack that come together grow as one,
 * and a series that comes alone into a stack rises out of zero across the
 * bars under it. A bar whose value goes leaves at once. As the values
 * change, the bars move to their new places, narrower or wider as the bars
 * beside them are shown or hidden. Neither with the chart's `animated` off.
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
  imports: [EnterOnce, MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => MiraBar) },
    { provide: MiraSeries, useExisting: forwardRef(() => MiraBar) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g
        class="mira-bar"
        [class.mira-bar-across]="horizontal()"
        [attr.fill]="color()"
        [style.--_mira-bar-baseline]="baseline() + 'px'"
      >
        @for (bar of bars(); track bar.index) {
          <svg:rect
            miraEnterOnce
            [attr.x]="bar.x"
            [attr.y]="bar.y"
            [attr.width]="bar.width"
            [attr.height]="bar.height"
          />
        }
      </svg:g>
    </ng-template>
  `,
  styles: `
    /* A bar grows as it comes into the chart: on the first render, as its
       series is added or shown again, and as its datum comes or gets a value.
       It grows out of the baseline, as every bar does, up for a value above
       zero and down for one below, or lying across, right and left; so a stack
       grows as one, each bar on the one before it. */
    rect.mira-entering {
      transform-box: view-box;
      transform-origin: 0 var(--_mira-bar-baseline);
      animation: mira-bar-grow var(--_mira-animation-duration) ease-in-out;
    }

    .mira-bar-across rect.mira-entering {
      transform-origin: var(--_mira-bar-baseline) 0;
      animation-name: mira-bar-grow-across;
    }

    @keyframes mira-bar-grow {
      from {
        transform: scaleY(0);
      }
    }

    @keyframes mira-bar-grow-across {
      from {
        transform: scaleX(0);
      }
    }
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

  /** Bars lie across a horizontal bar chart. */
  override readonly liesAcross = true

  // A rect per datum with a value, as drawn now: from where the value rests
  // to where it ends, whichever way that goes, and turned over in a
  // horizontal chart, where the bars lie across.
  protected readonly bars = computed(() => {
    const across = this.horizontal()

    return this.#drawn().flatMap((bar, index) => {
      if (bar === null) return []

      const start = Math.min(bar.base, bar.y)
      const length = Math.abs(bar.y - bar.base)

      // Lying across, where the bar starts in its band is the rect's top.
      return across
        ? { index, x: start, y: bar.x, width: length, height: bar.width }
        : { index, x: bar.x, y: start, width: bar.width, height: length }
    })
  })

  // The nearest chart: a bar in a line chart throws, even with a bar chart
  // further out.
  readonly #chart = inject(MiraCartesianContext)
  readonly #bandwidth = bandwidthOf(this.#chart)

  // The bar's place in each band. A stack takes one place, on each side it's
  // on, and a bar without a stack one of its own, side by side in the order
  // their first bars are written. Hidden bars count toward that order, so a
  // place stays where it is as bars are hidden; but only the places with a
  // bar shown share the band.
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

  // A bar per datum, at its place in the datum's band, from where its value
  // rests to where it ends, both kept on the plot; or null where the datum has
  // no value.
  readonly #points = computed<ReadonlyArray<BarPoint | null>>(() => {
    const spans = this.#chart.spans().get(this) ?? []
    const places = this.#chart.positions()
    const scale = this.valueScale()
    const { offset, width } = this.#slot()
    // Where the bar starts in its band, from the band's middle.
    const fromMiddle = offset - this.#bandwidth() / 2

    // A chart with bands lays its data out by category: each datum has a
    // place.
    return spans.map((span, index) =>
      span === null || span.value === null
        ? null
        : {
            x: places[index]! + fromMiddle,
            y: placeWithin(scale, span.end),
            base: placeWithin(scale, span.start),
            width,
          },
    )
  })

  // The bars as drawn now: on their way to `#points` while the chart moves
  // the series.
  readonly #drawn = injectMoving(
    this.#points,
    this.#chart.animationProgress,
    pointsBetween,
    pointsStayPut,
  )
}

// Outside the class on purpose: a class that names itself in its own body
// gets an alias assigned at the top of the built module, which bundlers keep,
// and then every app ships the bar, with bars or without.
function isBar(series: MiraSeries): series is MiraBar {
  return series instanceof MiraBar
}

// What a bar's place in the band goes by: its stack, or the bar itself. A
// stack is its side's: one stackId on both sides makes two stacks, which
// take two places.
function placeOf(bar: MiraBar): string | MiraBar {
  const stackId = bar.stackId()

  return stackId === undefined ? bar : `${bar.yAxis()} ${stackId}`
}

// The width of the chart's bands. A chart of points has none, and a bar there
// has nowhere to go.
function bandwidthOf(chart: MiraCartesianContext): Signal<number> {
  if (!chart.bandwidth) {
    throw new Error(
      '<mira-bar> must be inside a chart with bands, such as <mira-bar-chart>.',
    )
  }

  return chart.bandwidth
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
