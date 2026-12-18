import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
} from '@angular/core'

import { MiraChartLayer, MiraLayerContent } from '../chart-layer'
import { MiraCartesianContext } from './cartesian-context'

/**
 * Grid lines across the plot: across at the ticks of the left y scale, or of
 * the right one while the left one has no tick but at zero, as without values
 * on the left, and down at the ticks of the x scale, at each datum on
 * categories, or at every second, third… where the x axis leaves labels out,
 * and on a number axis at its round values or the ticks it's given, as many
 * as it keeps. In a horizontal bar chart, where the y scale lays the data
 * out, across at each datum, or at every second, third… where the y axis
 * leaves labels out, and down at the round values along x. Write it before
 * the series, so they're drawn over it.
 *
 * @example
 * ```html
 * <mira-cartesian-grid strokeDasharray="3 3" [vertical]="false" />
 * ```
 */
@Component({
  selector: 'mira-cartesian-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    {
      provide: MiraChartLayer,
      useExisting: forwardRef(() => MiraCartesianGrid),
    },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g
        class="mira-cartesian-grid"
        [attr.stroke-dasharray]="strokeDasharray() ?? null"
      >
        @if (horizontal()) {
          @for (tick of acrossTicks(); track tick.value) {
            <svg:line
              [attr.x1]="chart.plot().left"
              [attr.x2]="chart.plot().left + chart.plot().width"
              [attr.y1]="tick.offset"
              [attr.y2]="tick.offset"
            />
          }
        }
        @if (vertical()) {
          @for (tick of chart.xScale().ticks; track tick.value) {
            <svg:line
              [attr.x1]="tick.offset"
              [attr.x2]="tick.offset"
              [attr.y1]="chart.plot().top"
              [attr.y2]="chart.plot().top + chart.plot().height"
            />
          }
        }
      </svg:g>
    </ng-template>
  `,
  styles: `
    line {
      stroke: var(--_mira-grid-color);
    }
  `,
})
export class MiraCartesianGrid extends MiraChartLayer {
  /**
   * Lines across, at the ticks of the left y scale, or of the right one
   * while the left one has no tick but at zero, as without values on the left.
   * On by default.
   */
  readonly horizontal = input(true, { transform: booleanAttribute })
  /** Lines down, at the ticks of the x scale. On by default. */
  readonly vertical = input(true, { transform: booleanAttribute })
  /** Dashes the lines, as the svg attribute does: `"3 3"`. */
  readonly strokeDasharray = input<string>()

  protected readonly chart = inject(MiraCartesianContext)

  // Where the lines across run: at the left y scale's ticks, or at the right
  // one's while the left side has no tick but at zero: one with zeros only has
  // a tick at zero alone, and one without values, none. In a horizontal chart
  // they're the data whose labels the y axes keep, and the right scale is the
  // same one.
  protected readonly acrossTicks = computed(() => {
    const { ticks } = this.chart.yScale()

    return ticks.some(({ value }) => value !== 0)
      ? ticks
      : this.chart.rightYScale().ticks
  })
}
