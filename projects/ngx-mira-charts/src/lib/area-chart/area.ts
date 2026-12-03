import {
  ChangeDetectionStrategy,
  Component,
  type Signal,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  numberAttribute,
} from '@angular/core'

import { MiraCartesianContext } from '../core/cartesian/cartesian-context'
import { MiraChartLayer, MiraLayerContent } from '../core/chart-layer'
import { type LegendIcon, MiraSeries } from '../core/series'
import {
  type AreaPoint,
  type LineCurve,
  areaPath,
  linePath,
} from '../core/utils/path'

// A point of the area, and whether a value of the series is there: in a
// stack, the area thins to nothing where its series has none, with no dot.
type PlottedPoint = AreaPoint & { readonly value: number | null }

// A wash: the grid, and the series behind, stay in sight.
const DEFAULT_FILL_OPACITY = 0.1
// A gradient fades to nothing, so it starts stronger than a wash.
const DEFAULT_GRADIENT_OPACITY = 0.4

// Numbers the areas' gradients: an svg id is the page's, not its svg's, so
// each gradient needs one no other has.
let gradients = 0

/**
 * An area through the values under `dataKey`, a point per datum: a line
 * through them, on the same curves as `<mira-line>`, and the area between the
 * line and zero filled, down to zero from values above it and up from values
 * below it. A bigger dot, in a halo, marks the value under the pointer, and
 * with `dot`, a dot marks each value, as on a line. Where a datum has no
 * number under the key, the area breaks; a value alone between two gaps
 * shows only as its dot, with `dot`, and otherwise only under the pointer. It
 * goes in an area chart, or in a line chart, along with lines: write it
 * before a line it shouldn't cover.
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
 * @example
 * ```html
 * <mira-area dataKey="solar" stroke="#d97706" />
 * ```
 */
@Component({
  selector: 'mira-area',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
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
        <svg:path
          class="mira-area-fill"
          [attr.d]="area()"
          [attr.fill]="paint()"
          [attr.fill-opacity]="opacity()"
        />
        <svg:path
          class="mira-area-curve"
          [attr.d]="line()"
          [attr.stroke]="stroke()"
        />
        @if (dot()) {
          @for (point of dots(); track point.index) {
            <svg:circle
              class="mira-area-dot"
              r="4"
              [attr.cx]="point.x"
              [attr.cy]="point.y"
              [attr.fill]="stroke()"
            />
          }
        }
        @if (activePoint(); as point) {
          <svg:circle
            class="mira-area-halo"
            r="10"
            [attr.cx]="point.x"
            [attr.cy]="point.y"
            [attr.fill]="stroke()"
          />
          <svg:circle
            class="mira-area-active-dot"
            r="6"
            [attr.cx]="point.x"
            [attr.cy]="point.y"
            [attr.fill]="stroke()"
          />
        }
      </svg:g>
    </ng-template>
  `,
  styles: `
    .mira-area-curve {
      fill: none;
      stroke-width: 2;
    }

    .mira-area-halo {
      fill-opacity: 0.25;
    }

    .mira-area-active-dot {
      stroke: var(--_mira-background);
      stroke-width: 2;
    }
  `,
})
export class MiraArea extends MiraSeries {
  /**
   * The color of the area's line, through its values, of its dots, and of the
   * area itself unless `fill` sets another: `#3182bd` by default.
   */
  readonly stroke = input('#3182bd')

  /**
   * The area's color, the `stroke`'s unless set. Any svg paint goes, such as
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
   * Whether to mark the value under the pointer with a bigger dot, in a halo.
   * On by default.
   */
  readonly activeDot = input(true, { transform: booleanAttribute })

  /**
   * Whether the area fades out toward zero: from where its line is farthest
   * from zero at a value of its own, at `fillOpacity`, to nothing at zero, as
   * fast on either side of it, in a stack too. Off by default. It fades the
   * area's color, its `fill` or its `stroke`, which has to be a color then:
   * for a gradient of your own, set `fill` to it and leave this off.
   */
  readonly gradient = input(false, { transform: booleanAttribute })

  /**
   * The color of the area's line, for the tooltip and the legend. Set it with
   * `stroke`.
   */
  override readonly color: Signal<string> = this.stroke
  /** A square marks the area in the legend. */
  override readonly legendIcon: LegendIcon = 'square'

  protected readonly gradientId = `mira-area-gradient-${gradients++}`

  protected readonly line = computed(() =>
    linePath(this.#points(), this.curve()),
  )

  protected readonly area = computed(() =>
    areaPath(this.#points(), this.curve()),
  )

  protected readonly fillColor = computed(() => this.fill() || this.stroke())

  // What the area is painted with: its color, or its gradient.
  protected readonly paint = computed(() =>
    this.gradient() ? `url(#${this.gradientId})` : this.fillColor(),
  )

  protected readonly opacity = computed(
    () =>
      this.fillOpacity() ??
      (this.gradient() ? DEFAULT_GRADIENT_OPACITY : DEFAULT_FILL_OPACITY),
  )

  // Where the gradient runs along y: from as far above zero as the area
  // reaches with its values on either side of it, to as far below. Zero is in
  // its middle, so the area fades as fast both ways. Where it thins to
  // nothing, in a stack, it reaches nowhere of its own.
  protected readonly fade = computed(() => {
    const zero = this.#zero()
    const reach = this.#points().reduce(
      (far, point) =>
        point === null || point.value === null
          ? far
          : Math.max(far, Math.abs(point.y - zero)),
      0,
    )

    return { y1: zero - reach, y2: zero + reach }
  })

  // A dot per value, each with its datum's index, so its element stays with
  // its datum as the values around it come and go.
  protected readonly dots = computed(() =>
    this.#points().flatMap((point, index) =>
      point === null || point.value === null ? [] : [{ ...point, index }],
    ),
  )

  // The point under the pointer, if the area has a value there.
  protected readonly activePoint = computed(() => {
    if (!this.activeDot()) return null

    const index = this.#chart.activeIndex()

    if (index === null) return null

    const point = this.#points()[index]

    return point && point.value !== null ? point : null
  })

  readonly #chart = inject(MiraCartesianContext)
  // A point per datum, at the end of its span, over the start it rests on;
  // or null where the area breaks.
  readonly #points = computed<ReadonlyArray<PlottedPoint | null>>(() => {
    const spans = this.#chart.spans().get(this) ?? []
    const xs = this.#chart.xPositions()
    const y = this.#chart.yScale()

    return spans.map((span, index) =>
      span === null
        ? null
        : {
            x: xs[index],
            y: y(span.end),
            base: y(span.start),
            value: span.value,
          },
    )
  })

  // The y of zero, which the gradient fades to: the y axis always takes it in.
  readonly #zero = computed(() => this.#chart.yScale()(0))
}

// Takes `fillOpacity="0.4"` as well as `[fillOpacity]="0.4"`, and no value at
// all. A value that isn't a finite number, like `fillOpacity="half"`, counts
// as none.
function optionalNumber(value: unknown): number | undefined {
  const number = numberAttribute(value)

  return Number.isFinite(number) ? number : undefined
}
