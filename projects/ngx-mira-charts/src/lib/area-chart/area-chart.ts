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
import { pointPositions } from '../core/utils/scale'

/**
 * A chart of areas over categories, a point per datum: a line chart by
 * another name, so lines go in it too, and areas go in a line chart. What's
 * in it comes as content, drawn in the order it's written, so the first one
 * ends up at the bottom: write an area before a line it shouldn't cover. The
 * bigger dots on the values under the pointer go over it all. What it tells
 * the parts in it, `plot`, `yScale` and the rest, is described on
 * `MiraCartesianContext`, which parts of your own inject.
 *
 * @example
 * ```html
 * <mira-area-chart [data]="day">
 *   <mira-cartesian-grid />
 *   <mira-x-axis dataKey="hour" />
 *   <mira-y-axis />
 *   <mira-area dataKey="solar" stroke="#d97706" />
 *   <mira-line dataKey="usage" stroke="#3b82f6" />
 * </mira-area-chart>
 * ```
 */
@Component({
  selector: 'mira-area-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LayerOutlet],
  providers: [
    {
      provide: MiraCartesianContext,
      useExisting: forwardRef(() => MiraAreaChart),
    },
    { provide: TooltipSource, useClass: CartesianTooltipSource },
    { provide: LegendSource, useExisting: forwardRef(() => MiraAreaChart) },
  ],
  template: CHART_TEMPLATE,
  styles: CHART_STYLES,
})
export class MiraAreaChart extends MiraCartesianChart {
  /**
   * A point per datum, from edge to edge of the plot, or in its middle for a
   * single datum.
   */
  override readonly xPositions = computed<readonly number[]>(() => {
    const { left, width } = this.plot()

    return pointPositions(this.data().length, [left, left + width])
  })
}
