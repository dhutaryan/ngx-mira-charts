import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
  numberAttribute,
} from '@angular/core'

import { MiraChartLayer, MiraLayerContent } from '../chart-layer'
import { MiraCartesianContext } from './cartesian-context'

/**
 * The category axis under the plot: a tick per datum, labelled with the
 * datum's value under `dataKey`. Its line runs at zero, where values rise and
 * fall from; the ticks and labels stay under the plot, clear of values below
 * zero.
 *
 * @example
 * ```html
 * <mira-x-axis dataKey="month" />
 * ```
 */
@Component({
  selector: 'mira-x-axis',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => MiraXAxis) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g class="mira-x-axis">
        <svg:line
          [attr.x1]="chart.plot().left"
          [attr.x2]="chart.plot().left + chart.plot().width"
          [attr.y1]="baseline()"
          [attr.y2]="baseline()"
        />
        @for (tick of ticks(); track tick.index) {
          <svg:g
            [attr.transform]="'translate(' + tick.offset + ',' + bottom() + ')'"
          >
            <svg:line y2="6" />
            <svg:text y="9" dy="0.71em" text-anchor="middle">
              {{ tick.label }}
            </svg:text>
          </svg:g>
        }
      </svg:g>
    </ng-template>
  `,
  styles: `
    .mira-x-axis {
      font-size: 12px;
    }

    line {
      stroke: var(--_mira-axis-color);
    }

    text {
      fill: var(--_mira-axis-color);
    }
  `,
})
export class MiraXAxis extends MiraChartLayer {
  /** The key of each datum's category. Without one, the ticks show indexes. */
  readonly dataKey = input<string>()
  /** The room the axis takes under the plot, in px: 30 by default. */
  readonly height = input(30, { transform: numberAttribute })

  protected readonly chart = inject(MiraCartesianContext)
  // Where the ticks and labels hang from: the bottom of the plot.
  protected readonly bottom = computed(
    () => this.chart.plot().top + this.chart.plot().height,
  )

  // Where the axis line runs: at zero, kept on the plot.
  protected readonly baseline = computed(() => {
    const zero = this.chart.yScale()(0)

    return Math.min(this.bottom(), Math.max(this.chart.plot().top, zero))
  })

  // A tick at each datum, with its label and its datum's index: the chart
  // makes the labels from the `dataKey` of its x axis. The ticks are keyed by
  // that index, not by their label, which can repeat, nor by their place in
  // the list, which shifts once some are left out.
  protected readonly ticks = computed(() => {
    const xs = this.chart.xPositions()

    return this.chart
      .xLabels()
      .map((label, index) => ({ offset: xs[index], label, index }))
  })
}
