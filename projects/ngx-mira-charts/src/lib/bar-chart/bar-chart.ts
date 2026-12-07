import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
} from '@angular/core'

import { MiraCartesianChart } from '../core/cartesian/cartesian-chart'
import { MiraCartesianContext } from '../core/cartesian/cartesian-context'
import { CartesianTooltipSource } from '../core/cartesian/cartesian-tooltip-source'
import { CHART_STYLES, CHART_TEMPLATE } from '../core/chart'
import { LayerOutlet } from '../core/layer-outlet'
import { LegendSource } from '../core/legend-source'
import { TooltipSource } from '../core/tooltip-source'
import { bandPositions } from '../core/utils/scale'

/**
 * A chart of bars over categories, a band per datum. What's in it comes as
 * content, drawn in the order it's written, so the first one ends up at the
 * bottom. What it tells the parts in it, `plot`, `yScale` and the rest, is
 * described on `MiraCartesianContext`, which parts of your own inject.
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
  /** The middle of each datum's band. */
  override readonly xPositions = computed(() => this.#bands().positions)
  /** The width of each datum's band: the plot's, shared out among the data. */
  readonly xBandwidth = computed(() => this.#bands().bandwidth)

  // A band per datum, edge to edge across the plot.
  readonly #bands = computed(() => {
    const { left, width } = this.plot()

    return bandPositions(this.data().length, [left, left + width])
  })
}
