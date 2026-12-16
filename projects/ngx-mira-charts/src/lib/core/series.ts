import {
  Directive,
  type Signal,
  computed,
  inject,
  input,
  model,
} from '@angular/core'

import { MiraCartesianContext } from './cartesian/cartesian-context'
import type { YAxisPosition } from './cartesian/y-axis'
import { MiraChartLayer } from './chart-layer'
import { type AxisScale, placeWithin } from './utils/scale'

/** The shape that marks a series in the legend, in the series' color. */
export type LegendIcon = 'circle' | 'line' | 'square'

/**
 * A layer that plots the values under a key of the chart's data: a line,
 * bars or an area. The chart fits a y scale on each side to the values of
 * the series measured on that side, `yAxis`, that aren't hidden, whatever
 * kind they are, stacked where they share a `stackId`; a horizontal bar
 * chart fits its x scale to them all.
 *
 * A series extends this class, and provides itself under it as well as under
 * `MiraChartLayer`. It also implements `ownColor`, the color it's given, if
 * any, and `color`, the color it's drawn in: that one, or else its own entry
 * of `MiraCartesianContext.palette`. It draws its values where the chart puts
 * them, its own entry of `MiraCartesianContext.spans`, placed by its
 * `valueScale`, so it stacks along with the rest when it's given a
 * `stackId`.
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
   * Writes the series' values as text in the tooltip: `(value) => string`.
   * Unset, the axis that marks them does, by its `tickFormat`: the y axis of
   * the series' side, or the chart's only one, while no series is measured on
   * its own side; in a horizontal bar chart, the x axis. Where that has none,
   * they're numbers in the app's locale, with three decimals at most, or below
   * 1, three digits of their own. Give the series one where the chart has no
   * such axis, or where its ticks are too coarse for a value: "4K" at a tick,
   * but "3,980 kWh" in the tooltip.
   */
  readonly valueFormat = input<(value: number) => string>()

  /**
   * The stack the series goes in. Series with the same `stackId`, measured
   * on the same side (`yAxis`), stack on each other, in the order they're
   * written, the first nearest zero, and their side's y axis fits the
   * stacks: values above zero stack up from zero, and values below zero
   * down from it, so the two never overlap. A datum where a series in a
   * stack has no value counts as zero for the series after it, while the
   * series itself shows none there: no bar, a break in a line, an area
   * thinned to nothing, no dot, and no row in the tooltip. A series with no
   * value at all draws nothing. Unset, `''` or null, the series rests on
   * zero.
   */
  readonly stackId = input(undefined, {
    transform: (value: string | null | undefined) => value || undefined,
  })

  /**
   * The y axis the series is measured on: the left one, `'left'`, by
   * default, or the right one, `'right'`, which `<mira-y-axis
   * position="right">` marks, as for a measure of another size than the
   * series on the left, such as a price beside amounts of energy. The series
   * on each side make that side's y scale, the chart's `yScale` or
   * `rightYScale`, and stack only with the series on their own side. A
   * horizontal bar chart measures every series along x, on one scale: there,
   * `'right'` throws.
   */
  readonly yAxis = input<YAxisPosition>('left')

  /**
   * Whether the series is hidden: the chart doesn't draw it, fits its y axes
   * to the series that aren't, and leaves it out of the tooltip; the bars of
   * the visible series share its room in the band, and the series after it
   * in its stack close up. Shown by default. A click on its item in a
   * toggleable legend toggles it. Write `[hidden]="true"`, not a bare
   * `hidden`, to start hidden, or `[(hidden)]` to keep the state in your app.
   * An app that sets the state after a click binds it both ways: a one-way
   * binding takes effect only when its own value changes, so setting the
   * value it last set does nothing.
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
   * Whether the series can lie across a horizontal bar chart, with its
   * values along x, as bars do. A horizontal bar chart with a series that
   * can't, as a line or an area, hidden or shown, throws. A series of your own
   * that can draws its values by `valueScale` there, along x, and says so by
   * overriding the field: `override readonly liesAcross = true`.
   */
  readonly liesAcross: boolean = false

  /**
   * The color the series is given, if it is: a line's `stroke`, a bar's
   * `fill`, and an area's `stroke`, the color of its line. Without one, or
   * with `''`, the series takes a color from the chart's palette; with one,
   * it takes none from there, so the series after it go on from the color
   * before.
   */
  abstract readonly ownColor: Signal<string | undefined>

  /**
   * The color the series is drawn in: its `ownColor`, or the one the chart's
   * palette gives it. The tooltip marks the series' value with it, and the
   * legend its name. A color from the palette is a `var()` of the palette's
   * custom properties, which take their values in the chart, and in a legend
   * out of it from an element around both: use it in CSS there, as the
   * library's parts do, not in a script.
   */
  abstract readonly color: Signal<string>

  /**
   * Whether the series is in a horizontal bar chart, which lays its data out
   * down y and places their values along x: its y scale is then the one of
   * categories.
   */
  protected readonly horizontal = computed(
    () => this.#chart.yScale().type === 'category',
  )

  /**
   * The scale that places the series' values, and the zero they rest on:
   * the chart's `yScale` on the left, and its `rightYScale` with
   * `yAxis="right"`; in a horizontal bar chart, its `xScale`. Named apart
   * from the chart's `yScale`, which is the left one's only.
   */
  protected readonly valueScale = computed<AxisScale>(() => {
    if (this.horizontal()) return this.#chart.xScale()

    return this.yAxis() === 'right'
      ? this.#chart.rightYScale()
      : this.#chart.yScale()
  })

  /**
   * Where bars grow from, and an area is filled down to, on the `valueScale`:
   * zero, or where the axis leaves zero out, the edge of the plot nearest to
   * it.
   */
  protected readonly baseline = computed(() =>
    placeWithin(this.valueScale(), 0),
  )

  readonly #chart = inject(MiraCartesianContext)
}
