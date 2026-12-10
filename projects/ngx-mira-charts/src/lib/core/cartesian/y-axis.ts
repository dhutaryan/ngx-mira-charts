import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  computed,
  forwardRef,
  inject,
  input,
  numberAttribute,
} from '@angular/core'

import { MiraChartLayer, MiraLayerContent } from '../chart-layer'
import { tickValueFormat } from '../utils/format'
import {
  DEFAULT_TICK_COUNT,
  MiraCartesianContext,
  TICK_PADDING,
  TICK_SIZE,
} from './cartesian-context'

/** The side of the plot a y axis runs along. */
export type YAxisPosition = 'left' | 'right'

/**
 * A value axis beside the plot: left of it, by default, or right of it with
 * `position="right"`. It marks the y scale of its side, which fits the values
 * of the visible series measured on that side, and zero, rounded out to round
 * ticks: every series is measured on the left unless it says `yAxis="right"`.
 * With series on both sides, zero is at the same height on both axes, and where
 * their own ticks wouldn't put it there, each tick on the right lines up with
 * one on the left. An axis on a side without values, as while its series are
 * all hidden, shows only its line, and on a side whose values are all zero,
 * zero alone. An axis on a side no series is measured on marks the other side's
 * scale, so a right axis with no series of its own repeats the left one. A
 * chart takes one y axis on each side: a second one on a side throws. The ticks
 * read as numbers in the app's locale (`LOCALE_ID`), or as `tickFormat` writes
 * them.
 *
 * @example
 * ```html
 * <mira-y-axis [tickCount]="4" />
 * <mira-y-axis position="right" [tickFormat]="euros" />
 * ```
 */
@Component({
  selector: 'mira-y-axis',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => MiraYAxis) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g class="mira-y-axis">
        <svg:line
          [attr.x1]="x()"
          [attr.x2]="x()"
          [attr.y1]="chart.plot().top"
          [attr.y2]="chart.plot().top + chart.plot().height"
        />
        @for (tick of labelledTicks(); track tick.value) {
          <svg:g
            [attr.transform]="'translate(' + x() + ',' + tick.offset + ')'"
          >
            <svg:line [attr.x2]="outward().tickEnd" />
            <svg:text
              dy="0.32em"
              [attr.x]="outward().labelStart"
              [attr.text-anchor]="outward().anchor"
            >
              {{ tick.label }}
            </svg:text>
          </svg:g>
        }
      </svg:g>
    </ng-template>
  `,
  styles: `
    .mira-y-axis {
      font-size: 12px;
    }

    line {
      stroke: var(--_mira-axis-color);
    }

    /* Left to right in a page that runs right to left too: the labels'
       anchors keep them outside the axis, as the axis keeps its side. */
    text {
      fill: var(--_mira-axis-color);
      direction: ltr;
    }
  `,
})
export class MiraYAxis extends MiraChartLayer {
  /**
   * The side of the plot the axis runs along: `'left'`, by default, or
   * `'right'`. It marks the y scale of the series measured on that side,
   * which each series picks with its `yAxis`.
   */
  readonly position = input<YAxisPosition>('left')

  /**
   * The room the axis takes beside the plot, left of it or right of it, in
   * px: 60 by default.
   */
  readonly width = input(60, { transform: numberAttribute })

  /**
   * About how many ticks to show, 5 by default. The axis keeps its ticks 1, 2
   * or 5 times a power of ten apart, so it may show a few more or a few fewer.
   * Where the two y axes take the same steps, to put zero at the same height
   * on both, they show about as many as their two counts on average. A side
   * without a y axis of its own takes this one's count.
   */
  readonly tickCount = input(DEFAULT_TICK_COUNT, {
    transform: numberAttribute,
  })

  /**
   * Writes each tick's value as its label: `(value) => string`. Unset, a
   * number in the app's locale, with as many decimals as the ticks have:
   * 2,000 but 0.5.
   */
  readonly tickFormat = input<(value: number) => string>()

  protected readonly chart = inject(MiraCartesianContext)

  // Where the axis runs: along the left edge of the plot, or its right edge.
  protected readonly x = computed(() => {
    const { left, width } = this.chart.plot()

    return this.position() === 'right' ? left + width : left
  })

  // Where a tick ends and its label starts, away from the plot: left of a
  // left axis' line, and right of a right one's.
  protected readonly outward = computed(() => {
    const direction = this.position() === 'right' ? 1 : -1

    return {
      tickEnd: direction * TICK_SIZE,
      labelStart: direction * (TICK_SIZE + TICK_PADDING),
      anchor: direction > 0 ? 'start' : 'end',
    }
  })

  protected readonly labelledTicks = computed(() => {
    const { ticks } =
      this.position() === 'right'
        ? this.chart.rightYScale()
        : this.chart.yScale()
    const format = this.tickFormat() ?? tickValueFormat(ticks, this.#locale)

    return ticks.map((tick) => ({ ...tick, label: format(tick.value) }))
  })

  readonly #locale = inject(LOCALE_ID)
}
