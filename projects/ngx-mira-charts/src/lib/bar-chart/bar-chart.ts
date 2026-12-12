import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  forwardRef,
  input,
} from '@angular/core'

import { MiraCartesianChart } from '../core/cartesian/cartesian-chart'
import { MiraCartesianContext } from '../core/cartesian/cartesian-context'
import { CartesianTooltipSource } from '../core/cartesian/cartesian-tooltip-source'
import { CHART_STYLES, CHART_TEMPLATE } from '../core/chart'
import { LayerOutlet } from '../core/layer-outlet'
import { LegendSource } from '../core/legend-source'
import { TooltipSource } from '../core/tooltip-source'

/**
 * A chart of bars over categories, a band per datum, along x, or with
 * `horizontal`, down y. What's in it comes as content, drawn in the order
 * it's written, so the first one ends up at the bottom. What it tells the
 * parts in it, `plot`, `yScale` and the rest, is described on
 * `MiraCartesianContext`, which parts of your own inject.
 *
 * @example
 * ```html
 * <mira-bar-chart [data]="year">
 *   <mira-cartesian-grid />
 *   <mira-x-axis dataKey="month" />
 *   <mira-y-axis />
 *   <mira-bar dataKey="solar" fill="#d97706" />
 *   <mira-bar dataKey="usage" fill="#3b82f6" />
 * </mira-bar-chart>
 * ```
 */
@Component({
  selector: 'mira-bar-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LayerOutlet],
  providers: [
    {
      provide: MiraCartesianContext,
      useExisting: forwardRef(() => MiraBarChart),
    },
    { provide: TooltipSource, useClass: CartesianTooltipSource },
    { provide: LegendSource, useExisting: forwardRef(() => MiraBarChart) },
  ],
  template: CHART_TEMPLATE,
  styles: CHART_STYLES,
})
// Required, so the compiler checks the bands, which the context only may have.
export class MiraBarChart
  extends MiraCartesianChart
  implements Required<MiraCartesianContext>
{
  /**
   * Whether the bars lie across the plot: the data go down the y axis, a
   * band each, the first datum's at the top, and their values along x. Off
   * by default: the data go along x, and their values up y. Every series
   * then lies across, measured along x, on one scale: a series that can't,
   * as a line or an area, or one with `yAxis="right"`, throws, hidden too.
   * The y axes label the data, by their `dataKey`, the left one's, or else
   * the right one's, and the x axis' counts for nothing.
   */
  override readonly horizontal = input(false, { transform: booleanAttribute })

  /**
   * The width of each datum's band, or in a horizontal chart its height: the
   * plot's, shared out among the data.
   */
  readonly bandwidth = computed(() => {
    // From one datum's place to the next on the scale that lays the bands
    // out, from the left or from the top: 0 without data, where it places
    // every index in the middle.
    const scale = this.dataScale()

    return scale(1) - scale(0)
  })

  /** A band per datum, edge to edge across the plot, or down it. */
  protected override readonly categoryLayout = 'bands'
}
