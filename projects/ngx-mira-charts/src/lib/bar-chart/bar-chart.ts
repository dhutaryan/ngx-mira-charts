import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
} from '@angular/core'

import {
  CARTESIAN_CHART_STYLES,
  CARTESIAN_CHART_TEMPLATE,
  MiraCartesianChart,
} from '../core/cartesian/cartesian-chart'
import type { CartesianContext } from '../core/cartesian/cartesian-context'
import { provideCartesianChart } from '../core/cartesian/provide-cartesian-chart'
import { LayerOutlet } from '../core/layer-outlet'
import { bandPositions } from '../core/utils/scale'

/**
 * A chart of bars over categories, a band per datum. What's in it comes as
 * content, drawn in the order it's written, so the first one ends up at the
 * bottom.
 *
 * @example
 * ```html
 * <mira-bar-chart [data]="sales">
 *   <mira-cartesian-grid />
 *   <mira-x-axis dataKey="month" />
 *   <mira-y-axis />
 *   <mira-bar dataKey="revenue" fill="#8884d8" />
 *   <mira-bar dataKey="costs" fill="#82ca9d" />
 * </mira-bar-chart>
 * ```
 */
@Component({
  selector: 'mira-bar-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LayerOutlet],
  providers: [provideCartesianChart(forwardRef(() => MiraBarChart))],
  template: CARTESIAN_CHART_TEMPLATE,
  styles: CARTESIAN_CHART_STYLES,
})
// Required, so the compiler checks the bands, which the context only may have.
export class MiraBarChart
  extends MiraCartesianChart
  implements Required<CartesianContext>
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
