import {
  ChangeDetectionStrategy,
  Component,
  type Signal,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
} from '@angular/core'

import { ActiveDot } from '../core/active-dot'
import { MiraCartesianContext } from '../core/cartesian/cartesian-context'
import { PlotClip } from '../core/cartesian/plot-clip'
import {
  MiraChartLayer,
  MiraLayerContent,
  MiraTopLayerContent,
} from '../core/chart-layer'
import { EnterOnce } from '../core/enter-once'
import { injectMoving } from '../core/inject-moving'
import { type LegendIcon, MiraSeries } from '../core/series'
import { type LineCurve, type Point, linePath } from '../core/utils/path'
import { isOnPlot, runsPastPlot } from '../core/utils/plot'
import { pointsBetween, pointsStayPut } from '../core/utils/tween'

/**
 * A line through the values under `dataKey`, a point per datum, with a dot on
 * each value and a bigger one, in a halo, on the value under the pointer. The
 * bigger dot is drawn in the chart's top layer, over every layer: only what
 * the layers written after the line draw there, such as their bigger dots,
 * goes over it. It lets the pointer through, to what's under it. Where a
 * datum has no number under the key, or no place along a number axis, the
 * line breaks, or with `connectGaps` runs on to the next value; a value alone
 * between two gaps shows only as its dot. Past an end an axis is given, the
 * line is cut at the edge of the plot, and a value has no dot. With a
 * `stackId`, it's drawn on the series before it in the stack, on its side of
 * zero: each point at its value added to theirs. Where it has no value, it
 * still breaks, and counts as zero for the series after it. As it comes into
 * the chart, on the first render, as it's added or shown again, and as its
 * first values come after none, the line draws in along its path, through its
 * dots, which show at once. As its values change, the line and its dots move
 * to their new places: each point from where it was drawn, by its datum's
 * index. Neither with the chart's `animated` off.
 *
 * @example
 * ```html
 * <mira-line dataKey="solar" stroke="#d97706" />
 * ```
 */
@Component({
  selector: 'mira-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActiveDot,
    EnterOnce,
    MiraLayerContent,
    MiraTopLayerContent,
    PlotClip,
  ],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => MiraLine) },
    { provide: MiraSeries, useExisting: forwardRef(() => MiraLine) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g class="mira-line">
        <svg:g [miraPlotClip]="runsPastPlot()" [margin]="1">
          <svg:path
            #drawing="miraEnterOnce"
            class="mira-line-curve"
            [miraEnterOnce]="hasPoints()"
            [attr.pathLength]="drawing.entered() ? null : 1"
            [attr.d]="path()"
            [attr.stroke]="color()"
          />
        </svg:g>
        @if (dot()) {
          @for (point of dots(); track point.index) {
            <svg:circle
              class="mira-line-dot"
              r="4"
              [attr.cx]="point.x"
              [attr.cy]="point.y"
              [attr.fill]="color()"
            />
          }
        }
      </svg:g>
    </ng-template>
    <ng-template miraTopLayerContent>
      @if (activePoint(); as point) {
        <svg:g [miraActiveDot]="point" [color]="color()" />
      }
    </ng-template>
  `,
  styles: `
    .mira-line-curve {
      fill: none;
      stroke-width: 2;
    }

    /* The line draws in along its path as it comes into the chart: on the
       chart's first render, and as it's added or shown again. Its length
       counts as 1 meanwhile, so one dash covers it all, and moving the dash on
       draws it in; then it's in px again, as a dash of the app's takes it.
       Each of its stretches between the gaps draws in from its own start. */
    .mira-line-curve.mira-entering {
      animation: mira-line-draw var(--_mira-animation-duration) ease-in-out;
    }

    @keyframes mira-line-draw {
      from {
        stroke-dasharray: 1;
        stroke-dashoffset: 1;
      }

      to {
        stroke-dasharray: 1;
        stroke-dashoffset: 0;
      }
    }
  `,
})
export class MiraLine extends MiraSeries {
  /**
   * The color of the line and of its dots. Unset, the line takes one from
   * the chart's palette.
   */
  readonly stroke = input<string>()
  /** How the line goes from one value to the next, `'linear'` by default. */
  readonly curve = input<LineCurve>('linear')
  /** Whether to mark each value with a dot. On by default. */
  readonly dot = input(true, { transform: booleanAttribute })

  /**
   * Whether the line runs on from a value over the data without one, or
   * without a place along a number axis, to the next value, rather than
   * breaking there, as for series measured at moments of their own and
   * written in one list of rows. Off by default. With a `stackId` it changes
   * nothing: a line in a stack breaks.
   */
  readonly connectGaps = input(false, { transform: booleanAttribute })

  /**
   * Whether to mark the value under the pointer with a bigger dot, in a halo.
   * On by default.
   */
  readonly activeDot = input(true, { transform: booleanAttribute })

  /** The line's own color, its `stroke`. */
  override readonly ownColor: Signal<string | undefined> = this.stroke

  /** The line's color: its `stroke`, or the one the palette gives it. */
  override readonly color: Signal<string> = computed(
    () => this.stroke() || (this.#chart.palette().get(this) ?? ''),
  )

  /** A stretch of line marks the line in the legend. */
  override readonly legendIcon: LegendIcon = 'line'

  // The line, cut at the sides of the plot, as with an x axis that shows a part
  // of the data.
  protected readonly path = computed(() =>
    linePath(this.#pathPoints(), this.curve(), this.#chart.plot()),
  )

  // Whether the line runs past the top or the bottom of the plot, as with
  // values past an end its y axis is given: it's clipped there then, with room
  // for half its 2px past the edge, so that it keeps all of them along it.
  protected readonly runsPastPlot = computed(() =>
    runsPastPlot(this.#pathPoints(), this.#chart.plot()),
  )

  // Whether the line has a point to draw. It draws in once it has: as it
  // comes into the chart with values, or as its first values come after
  // none, as from a request.
  protected readonly hasPoints = computed(() =>
    this.#points().some((point) => point !== null),
  )

  // A dot per value on the plot, each with its datum's index, so its element
  // stays with its datum as the values around it come and go. A dot is drawn
  // whole, or not at all: one on an edge of the plot reaches past it.
  protected readonly dots = computed(() => {
    const plot = this.#chart.plot()

    return this.#drawn().flatMap((point, index) =>
      point === null || !isOnPlot(point, plot) ? [] : [{ ...point, index }],
    )
  })

  // The dot under the pointer, if its datum has one, whether they show or not.
  protected readonly activePoint = computed(() => {
    if (!this.activeDot()) return null

    const index = this.#chart.activeIndex()

    return this.dots().find((dot) => dot.index === index) ?? null
  })

  readonly #chart = inject(MiraCartesianContext)
  // A point per datum, at the end of its span, or null where the datum has
  // no value to plot, or no place along x: a line breaks there, in a stack
  // too.
  readonly #points = computed<ReadonlyArray<Point | null>>(() => {
    const spans = this.#chart.spans().get(this) ?? []
    const xs = this.#chart.positions()
    const y = this.valueScale()

    return spans.map((span, index) => {
      const x = xs[index]

      return span === null || span.value === null || x === null
        ? null
        : { x, y: y(span.end) }
    })
  })

  // The points as drawn now: on their way to `#points` while the chart moves
  // the series.
  readonly #drawn = injectMoving(
    this.#points,
    this.#chart.animationProgress,
    pointsBetween,
    pointsStayPut,
  )

  // The points the line runs through: with `connectGaps`, outside a stack, only
  // the points there are, so the line runs on over the gaps.
  readonly #pathPoints = computed(() =>
    this.connectGaps() && this.stackId() === undefined
      ? this.#drawn().filter((point) => point !== null)
      : this.#drawn(),
  )
}
