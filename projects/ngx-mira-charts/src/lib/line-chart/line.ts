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
import {
  MiraChartLayer,
  MiraLayerContent,
  MiraTopLayerContent,
} from '../core/chart-layer'
import { type LegendIcon, MiraSeries } from '../core/series'
import { type LineCurve, type Point, linePath } from '../core/utils/path'

/**
 * A line through the values under `dataKey`, a point per datum, with a dot on
 * each value and a bigger one, in a halo, on the value under the pointer. The
 * bigger dot is drawn in the chart's top layer, over every layer: only what
 * the layers written after the line draw there, such as their bigger dots,
 * goes over it. It lets the pointer through, to what's under it. Where a
 * datum has no number under the key, the line breaks; a value alone between
 * two gaps shows only as its dot. With a `stackId`, it's drawn on the series
 * before it in the stack, on its side of zero: each point at its value added
 * to theirs. Where it has no value, it still breaks, and counts as zero for
 * the series after it.
 *
 * @example
 * ```html
 * <mira-line dataKey="solar" stroke="#d97706" />
 * ```
 */
@Component({
  selector: 'mira-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ActiveDot, MiraLayerContent, MiraTopLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => MiraLine) },
    { provide: MiraSeries, useExisting: forwardRef(() => MiraLine) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g class="mira-line">
        <svg:path
          class="mira-line-curve"
          [attr.d]="path()"
          [attr.stroke]="color()"
        />
        @if (dot()) {
          @for (point of dots(); track $index) {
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

  protected readonly path = computed(() =>
    linePath(this.#points(), this.curve()),
  )

  protected readonly dots = computed(() =>
    this.#points().filter((point) => point !== null),
  )

  // The point under the pointer, if the line has a value there.
  protected readonly activePoint = computed(() => {
    if (!this.activeDot()) return null

    const index = this.#chart.activeIndex()

    if (index === null) return null

    return this.#points()[index] ?? null
  })

  readonly #chart = inject(MiraCartesianContext)
  // A point per datum, at the end of its span, or null where the datum has
  // no value to plot: a line breaks there, in a stack too.
  readonly #points = computed<ReadonlyArray<Point | null>>(() => {
    const spans = this.#chart.spans().get(this) ?? []
    const xs = this.#chart.xPositions()
    const y = this.#chart.yScale()

    return spans.map((span, index) =>
      span === null || span.value === null
        ? null
        : { x: xs[index], y: y(span.end) },
    )
  })
}
