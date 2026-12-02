import { Directive, type Signal, computed, input, model } from '@angular/core'

import { MiraChartLayer } from './chart-layer'

/** The shape that marks a series in the legend, in the series' color. */
export type LegendIcon = 'circle' | 'line' | 'square'

/**
 * A layer that plots the values under a key of the chart's data: a line,
 * bars or an area. The chart fits its y axis to the values of all its series
 * that aren't hidden, whatever kind they are.
 *
 * A series extends this class, and provides itself under it as well as under
 * `MiraChartLayer`. It also implements `color`, the color it's drawn in.
 */
@Directive()
export abstract class MiraSeries extends MiraChartLayer {
  /** The key of the values to plot. */
  readonly dataKey = input.required<string>()

  /**
   * What the tooltip and the legend call the series. Unset, they call it by
   * its `dataKey`.
   */
  readonly name = input<string>()

  /**
   * Whether the series is hidden: the chart doesn't draw it, fits its y axis
   * to the series that aren't, and leaves it out of the tooltip; the bars of
   * the visible series share its room in the band. Shown by default. A click
   * on its item in a toggleable legend toggles it. Write `[hidden]="true"`,
   * not a bare `hidden`, to start hidden, or `[(hidden)]` to keep the state in
   * your app. An app that sets the state after a click binds it both ways: a
   * one-way binding takes effect only when its own value changes, so setting
   * the value it last set does nothing.
   */
  readonly hidden = model(false)

  /** What the series is called: its `name`, or its `dataKey` without one. */
  readonly displayName = computed(() => this.name() ?? this.dataKey())

  /**
   * The shape that marks the series in the legend: `'line'` for a line,
   * `'square'` for bars and areas, and `'circle'` by default. A series of your
   * own picks the shape that looks like what it draws by overriding the
   * field: `override readonly legendIcon: LegendIcon = 'square'`.
   */
  readonly legendIcon: LegendIcon = 'circle'

  /**
   * The color the series is drawn in: a line's `stroke`, a bar's `fill`, and
   * an area's `stroke`, the color of its line, whatever its `fill`. The
   * tooltip marks the series' value with it, and the legend its name.
   */
  abstract readonly color: Signal<string>
}
