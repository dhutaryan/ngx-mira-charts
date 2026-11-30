import { Directive, type Signal, input } from '@angular/core'

import { MiraChartLayer } from './chart-layer'

/**
 * A layer that plots the values under a key of the chart's data: a line or
 * bars now, areas later. The chart fits its y axis to the values of all its
 * series, whatever kind they are.
 *
 * A series extends this class, and provides itself under it as well as under
 * {@link MiraChartLayer}. It also implements `color`, the color it's drawn
 * in.
 */
@Directive()
export abstract class MiraSeries extends MiraChartLayer {
  /** The key of the values to plot. */
  readonly dataKey = input.required<string>()

  /**
   * What the tooltip calls the series. Unset, the tooltip calls it by its
   * `dataKey`.
   */
  readonly name = input<string>()

  /**
   * The color the series is drawn in: a line's `stroke`, a bar's `fill`. The
   * tooltip marks the series' value with it.
   */
  abstract readonly color: Signal<string>
}
