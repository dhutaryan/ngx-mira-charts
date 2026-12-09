import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  forwardRef,
  inject,
  input,
} from '@angular/core'

import { MiraChartLayer, MiraLayerContent } from '../chart-layer'
import { MiraCartesianContext } from './cartesian-context'

/**
 * Grid lines across the plot: across at the ticks of the y scale, and down
 * at the ticks of the x scale, at each datum on categories, and on a number
 * axis at its round values or the ticks it's given. Write it before the
 * series, so they're drawn over it.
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
          @for (tick of chart.yScale().ticks; track tick.value) {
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
  /** Lines across, at the ticks of the y scale. On by default. */
  readonly horizontal = input(true, { transform: booleanAttribute })
  /** Lines down, at the ticks of the x scale. On by default. */
  readonly vertical = input(true, { transform: booleanAttribute })
  /** Dashes the lines, as the svg attribute does: `"3 3"`. */
  readonly strokeDasharray = input<string>()

  protected readonly chart = inject(MiraCartesianContext)
}
