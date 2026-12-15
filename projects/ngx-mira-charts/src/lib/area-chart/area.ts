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
import { optionalNumber } from '../core/utils/input'
import {
  type AreaPoint,
  type LineCurve,
  type Point,
  areaPath,
  linePath,
} from '../core/utils/path'
import { isOnPlot, runsPastPlot } from '../core/utils/plot'
import { pointsBetween, pointsStayPut } from '../core/utils/tween'
import { uniqueId } from '../core/utils/unique-id'

// A point of the area, and whether a value of the series is there: in a
// stack, the area thins to nothing where its series has none, with no dot.
type PlottedPoint = AreaPoint & { readonly value: number | null }

// A wash: the grid, and the series behind, stay in sight.
const DEFAULT_FILL_OPACITY = 0.1
// A gradient fades to nothing, so it starts stronger than a wash.
const DEFAULT_GRADIENT_OPACITY = 0.4

/**
 * An area through the values under `dataKey`, a point per datum: a line
 * through them, on the same curves as `<mira-line>`, and the area between the
 * line and zero filled, down to zero from values above it and up from values
 * below it. A bigger dot, in a halo, marks the value under the pointer, drawn
 * over every layer of the chart and letting the pointer through, and with
 * `dot`, a dot marks each value, as on a line. Where a datum has no number
 * under the key, or no place along a number axis, the area breaks; a value
 * alone between two gaps shows only as its dot, with `dot`, and otherwise
 * only under the pointer. With `connectGaps`, the area and its line run on
 * from a value over the data without one to the next value instead. It goes
 * in an area chart, or in a line chart, along with lines: write it before a
 * line it shouldn't cover. Past an end an axis is given, the area and its line
 * are cut at the edge of the plot, and a value has no dot; where the y axis
 * leaves zero out, the area is filled to the edge nearest to it instead.
 *
 * With a `stackId`, the area is filled down to the area before it in the
 * stack, on its side of zero, rather than to zero, and where it has no value
 * it thins to nothing instead of breaking, so the areas after it stay on it.
 * Its edges both take its own curve: give the areas of a stack one curve, or
 * the edges where they meet part. A monotone curve bends each line by its own
 * neighbours, so where an area is zero beside values that turn, its line can
 * dip a little under the area before it; straight lines can't. Keep each area
 * of a stack on one side of zero: one that crosses it moves to the other
 * side's stack there, and leaves a hole between the two values.
 *
 * As it comes into the chart, on the first render, as it's added or shown
 * again, and as its first values come after none, the area and its line
 * open from left to right, its dots shown at once. As its values change, it
 * moves to its new places, what it rests on too, so it stays on the area
 * before it in its stack. Neither with the chart's `animated` off.
 *
 * @example
 * ```html
 * <mira-area dataKey="solar" stroke="#d97706" />
 * ```
 */
@Component({
  selector: 'mira-area',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActiveDot,
    EnterOnce,
    MiraLayerContent,
    MiraTopLayerContent,
    PlotClip,
  ],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => MiraArea) },
    { provide: MiraSeries, useExisting: forwardRef(() => MiraArea) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g class="mira-area">
        @if (gradient()) {
          <svg:defs>
            <svg:linearGradient
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              [attr.id]="gradientId"
              [attr.y1]="fade().y1"
              [attr.y2]="fade().y2"
            >
              <svg:stop offset="0" [attr.stop-color]="fillColor()" />
              <svg:stop
                offset="0.5"
                stop-opacity="0"
                [attr.stop-color]="fillColor()"
              />
              <svg:stop offset="1" [attr.stop-color]="fillColor()" />
            </svg:linearGradient>
          </svg:defs>
        }
        <svg:g class="mira-area-shape" [miraEnterOnce]="hasValues()">
          <svg:g [miraPlotClip]="runsPastPlot()">
            <svg:path
              class="mira-area-fill"
              [attr.d]="area()"
              [attr.fill]="paint()"
              [attr.fill-opacity]="opacity()"
            />
          </svg:g>
          <svg:g [miraPlotClip]="runsPastPlot()" [margin]="1">
            <svg:path
              class="mira-area-curve"
              [attr.d]="line()"
              [attr.stroke]="color()"
            />
          </svg:g>
        </svg:g>
        @if (dot()) {
          @for (point of dots(); track point.index) {
            <svg:circle
              class="mira-area-dot"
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
    .mira-area-curve {
      fill: none;
      stroke-width: 2;
    }

    /* The area and its line open from left to right as the area comes into
       the chart, past the line's width; its dots show at once. */
    .mira-area-shape.mira-entering {
      animation: mira-area-open var(--_mira-animation-duration) ease-in-out;
    }

    @keyframes mira-area-open {
      from {
        clip-path: inset(-10px calc(100% + 10px) -10px -10px);
      }

      to {
        clip-path: inset(-10px);
      }
    }
  `,
})
export class MiraArea extends MiraSeries {
  /**
   * The color of the area's line, through its values, of its dots, and of the
   * area itself unless `fill` sets another. Unset, the area takes one from the
   * chart's palette.
   */
  readonly stroke = input<string>()

  /**
   * The area's color, its line's unless set. Any svg paint goes, such as
   * `url(#sunset)` for a gradient or a pattern of your own, in an svg on the
   * page; `fillOpacity` still applies over it, so set that to 1 to keep a
   * gradient's own opacities.
   */
  readonly fill = input<string>()

  /**
   * How opaque the area is, from 0 to 1, where it's strongest: 0.1 by default,
   * a wash that keeps the grid and the series behind it in sight; with
   * `gradient`, 0.4 at the value farthest from zero. A value that isn't a
   * finite number counts as unset.
   */
  readonly fillOpacity = input<number | undefined, unknown>(undefined, {
    transform: optionalNumber,
  })

  /**
   * How the line goes from one value to the next, `'linear'` by default; the
   * area follows it.
   */
  readonly curve = input<LineCurve>('linear')

  /**
   * Whether to mark each value with a dot. Off by default: the area shows the
   * values' shape, and the bigger dot the value under the pointer.
   */
  readonly dot = input(false, { transform: booleanAttribute })

  /**
   * Whether the area and its line run on from a value over the data without
   * one, or without a place along a number axis, to the next value, rather
   * than breaking there, as for series measured at moments of their own and
   * written in one list of rows. Off by default. With a `stackId` it changes
   * nothing: an area in a stack thins to nothing where it has no value, and
   * breaks where a datum has no place.
   */
  readonly connectGaps = input(false, { transform: booleanAttribute })

  /**
   * Whether to mark the value under the pointer with a bigger dot, in a halo.
   * On by default.
   */
  readonly activeDot = input(true, { transform: booleanAttribute })

  /**
   * Whether the area fades out toward zero: from where its line is farthest
   * from zero at a value of its own, at `fillOpacity`, to nothing at zero, or
   * at the edge of the plot where the y axis leaves zero out, as fast on either
   * side of it, in a stack too. Off by default. It fades the area's color, its
   * `fill` or its line's, which has to be a color then: for a gradient of your
   * own, set `fill` to it and leave this off.
   */
  readonly gradient = input(false, { transform: booleanAttribute })

  /** The area's own color, its `stroke`, whatever its `fill`. */
  override readonly ownColor: Signal<string | undefined> = this.stroke

  /**
   * The color of the area's line: its `stroke`, or the one the palette gives
   * it.
   */
  override readonly color: Signal<string> = computed(
    () => this.stroke() || (this.#chart.palette().get(this) ?? ''),
  )

  /** A square marks the area in the legend. */
  override readonly legendIcon: LegendIcon = 'square'

  protected readonly gradientId = uniqueId('area-gradient')

  // Whether the area has a value to show. It opens once it has: as it comes
  // into the chart with values, or as its first values come after none, as
  // from a request.
  protected readonly hasValues = computed(() =>
    this.#points().some((point) => point !== null && point.value !== null),
  )

  // The area's line, and the area, both cut at the sides of the plot, as with
  // an x axis that shows a part of the data.
  protected readonly line = computed(() =>
    linePath(this.#pathPoints(), this.curve(), this.#chart.plot()),
  )

  protected readonly area = computed(() =>
    areaPath(this.#pathPoints(), this.curve(), this.#chart.plot()),
  )

  // Whether the area runs past the top or the bottom of the plot, its line or
  // what it rests on, as with values past an end its y axis is given: it's
  // clipped there then, its line with room for half its 2px past the edge, so
  // that it keeps all of them along it.
  protected readonly runsPastPlot = computed(() =>
    runsPastPlot(this.#pathPoints(), this.#chart.plot()),
  )

  protected readonly fillColor = computed(() => this.fill() || this.color())

  // What the area is painted with: its color, or its gradient.
  protected readonly paint = computed(() =>
    this.gradient() ? `url(#${this.gradientId})` : this.fillColor(),
  )

  protected readonly opacity = computed(
    () =>
      this.fillOpacity() ??
      (this.gradient() ? DEFAULT_GRADIENT_OPACITY : DEFAULT_FILL_OPACITY),
  )

  // Where the gradient runs along y: from as far above the baseline as the area
  // reaches on the plot with its values on either side of it, to as far below.
  // The baseline is in its middle, so the area fades as fast both ways. Where
  // it thins to nothing, in a stack, it reaches nowhere of its own; and past
  // the plot, where it's cut, a value would only make what shows fainter. With
  // no value between the sides of the plot, the area crosses it from one past
  // them to another, and fades by all it has.
  protected readonly fade = computed(() => {
    const [{ y: baseline }] = this.#drawnBaseline()
    const plot = this.#chart.plot()
    const values = this.#drawn()
      .filter((point) => point !== null)
      .filter(({ value }) => value !== null)
    const shown = values.filter(({ x }) => isOnPlot({ x, y: baseline }, plot))
    const reach = (shown.length ? shown : values)
      .map(({ y }) => Math.min(plot.top + plot.height, Math.max(plot.top, y)))
      .reduce((far, y) => Math.max(far, Math.abs(y - baseline)), 0)

    return { y1: baseline - reach, y2: baseline + reach }
  })

  // A dot per value on the plot, each with its datum's index, so its element
  // stays with its datum as the values around it come and go. A dot is drawn
  // whole, or not at all: one on an edge of the plot reaches past it.
  protected readonly dots = computed(() => {
    const plot = this.#chart.plot()

    return this.#drawn().flatMap((point, index) =>
      point === null || point.value === null || !isOnPlot(point, plot)
        ? []
        : [{ ...point, index }],
    )
  })

  // The dot under the pointer, if its datum has one, whether they show or not.
  protected readonly activePoint = computed(() => {
    if (!this.activeDot()) return null

    const index = this.#chart.activeIndex()

    return this.dots().find((dot) => dot.index === index) ?? null
  })

  readonly #chart = inject(MiraCartesianContext)
  // A point per datum, at the end of its span, over the start it rests on;
  // or null where the area breaks, as where a datum has no place along x.
  // Alone, the area rests on zero, kept on the plot. In a stack, it rests on
  // the area before it wherever that is: kept on the plot too, its edge would
  // part from the line of that area on its way past it.
  readonly #points = computed<ReadonlyArray<PlottedPoint | null>>(() => {
    const spans = this.#chart.spans().get(this) ?? []
    const xs = this.#chart.positions()
    const y = this.valueScale()
    const alone = this.stackId() === undefined

    return spans.map((span, index) => {
      const x = xs[index]

      return span === null || x === null
        ? null
        : {
            x,
            y: y(span.end),
            base: alone ? this.baseline() : y(span.start),
            value: span.value,
          }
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

  // The points the area and its line run through: with `connectGaps`, outside a
  // stack, only the points there are, so they run on over the gaps.
  readonly #pathPoints = computed(() =>
    this.connectGaps() && this.stackId() === undefined
      ? this.#drawn().filter((point) => point !== null)
      : this.#drawn(),
  )

  // The baseline as drawn now, which the gradient fades to: as a change takes
  // it elsewhere, it moves there along with the series.
  readonly #drawnBaseline = injectMoving(
    computed<readonly Point[]>(() => [{ x: 0, y: this.baseline() }]),
    this.#chart.animationProgress,
    pointsBetween,
    pointsStayPut,
  )
}
