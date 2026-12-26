import type { Signal } from '@angular/core'

import type { MiraSeries } from '../series'
import type { ChartDatum, ChartSize, PlotArea } from '../types'
import type { Point } from '../utils/path'
import type { AxisScale } from '../utils/scale'
import type { Span } from '../utils/stack'
import type { YAxisPosition } from './y-axis'

/** The datum under the pointer, and where it is. */
export type ActiveDatum = {
  /** Its index in the data. */
  readonly index: number
  /** The row itself. */
  readonly datum: ChartDatum
  /**
   * Its place in px within the chart's svg, as `positions` has it: its x, or
   * its y in a horizontal bar chart.
   */
  readonly position: number
  /** Its label, as `labels` has it. */
  readonly label: string
}

/**
 * About how many round ticks an axis aims for, the y axis and a number x
 * axis, unless it asks for another number.
 *
 * @internal
 */
export const DEFAULT_TICK_COUNT = 5

/**
 * How far an axis' ticks reach out from its line, in px: as far as d3-axis
 * draws them by default.
 *
 * @internal
 */
export const TICK_SIZE = 6

/**
 * The room between the end of a tick and its label, in px: as much as
 * d3-axis leaves by default.
 *
 * @internal
 */
export const TICK_PADDING = 3

/**
 * How far from an axis' line its labels start, in px: past its ticks, and the
 * room beside them.
 *
 * @internal
 */
export const LABEL_OFFSET = TICK_SIZE + TICK_PADDING

/**
 * The size of the font the axes write their labels in, in px.
 *
 * @internal
 */
export const AXIS_FONT_SIZE = 12

/**
 * The room an axis leaves between two of its labels, side by side or one
 * above another, in px: half the axes' own font size, whatever size the page
 * gives their labels. Where they'd be closer, it leaves some out.
 *
 * @internal
 */
export const LABEL_GAP = AXIS_FONT_SIZE / 2

// A class of its own rather than the chart's: the library's parts can't
// import the chart, which imports the axes to leave them room. The way
// Angular Material's tabs inject `MAT_TAB_GROUP`.
/**
 * What a chart with an x and a y axis tells the parts in it: its data and
 * series, its size and plot area, its scales, the labels of the data, and the
 * pointer and the datum under it. Every kind of chart provides itself under
 * it, and the library's own parts inject it. Inject it in a part of your own:
 * a layer that draws in the chart's svg (`MiraChartLayer`), or a component
 * that shows something in HTML over it.
 *
 * A chart lays its data out along x and places their values along y, but a
 * horizontal bar chart turns that around: its data go down y, and their
 * values along x. A part that places values tells which by the y scale's
 * `type`, which is then `'category'`.
 *
 * Each value is a signal: a template or a `computed` that reads it follows
 * the chart as its data, series and size change. Places are in px within the
 * chart's svg, worked out at the size it draws at. HTML in the chart's
 * content is laid over the svg from its top left corner, so it takes the same
 * px, and it lets the pointer through to the svg: give what takes clicks
 * `pointer-events: auto`.
 *
 * @example
 * ```ts
 * protected readonly y = computed(() => this.#chart.yScale()(this.value()))
 *
 * readonly #chart = inject(MiraCartesianContext)
 * ```
 */
export abstract class MiraCartesianContext {
  /** The rows the chart plots, its `data`. */
  abstract readonly data: Signal<readonly ChartDatum[]>

  /**
   * Every series in the chart, of whatever kind, in the order they're
   * written, hidden ones too. A series' `hidden` can be set from here, as a
   * toggleable legend does when its item is clicked.
   */
  abstract readonly series: Signal<readonly MiraSeries[]>

  /**
   * The series that aren't hidden, in the order they're written: the ones the
   * chart draws, and fits its scales of values to.
   */
  abstract readonly visibleSeries: Signal<readonly MiraSeries[]>

  /**
   * Where the values of each visible series sit: a `Span` per datum, in the
   * order of the data, which the y scale of the series' side places,
   * `yScale` or `rightYScale`, or in a horizontal bar chart, `xScale`. A
   * series without a `stackId` runs from zero to each value, and has a null
   * span where it has none. Series with the same `stackId`, measured on the
   * same side, stack in the order they're written: a value above zero rests
   * on the end of the last one above zero before it, and a value below zero
   * on the last one below zero.
   *
   * In a stack, a zero, and a datum with no value, rest on the series' own
   * side: above zero for a series with a value above it, below for one with
   * values below zero only, and for a series of zeros, its stack's side. A
   * datum with no value has a span with a null `value` and no height there,
   * and a series with no value at all has null spans. A hidden series has no
   * entry.
   */
  abstract readonly spans: Signal<
    ReadonlyMap<MiraSeries, ReadonlyArray<Span | null>>
  >

  /**
   * The color the chart's palette gives each series without a color of its
   * own (`MiraSeries.ownColor`), hidden ones too, as a CSS value:
   * `var(--_mira-palette-color-1)` to `-8`, the palette's custom properties,
   * and past the eighth `var(--mira-palette-color-9, …)` and on, with the
   * first colors again where those aren't set.
   * The series take its colors in the order they're written, and each keeps
   * its color while it's in the chart: a series that's removed leaves its
   * color to the next one that comes, and one that comes back is a new one,
   * which takes the first color no series has. A series with a color of its
   * own has no entry.
   */
  abstract readonly palette: Signal<ReadonlyMap<MiraSeries, string>>

  /**
   * The size the chart draws at, in px: its `width` and `height`, or its
   * container's. A side the container doesn't give it, as on the server, in
   * the first frame, while it's hidden or in a container without a height, is
   * 600 wide or 300 tall.
   */
  abstract readonly size: Signal<ChartSize>

  /**
   * Where the series are drawn: the chart less its margin, and the room its
   * axes and its legend take.
   */
  abstract readonly plot: Signal<PlotArea>

  /**
   * Places values along y for the series measured on the left, as every
   * series is unless it says `yAxis="right"`: called with a value, it gives
   * its y, from the bottom of the plot to its top. Its `invert` gives the value
   * at a y, as a drag needs.
   *
   * It spans the `spans` of the visible series, their stacks included, at the
   * data the x axis shows, and zero, rounded out to round ticks. An end the
   * left y axis is given, its `min` or its `max`, stays exactly where it is,
   * and with its `includeZero` off, zero is left out. A value past either end
   * maps past the plot, where the library's series are cut: cut what a part of
   * your own draws there, or leave it out.
   *
   * Its `ticks` are the round values, each with its y, where the left y axis
   * puts its labels and the grid its lines across: about 5 of them, or about as
   * many as the axis' `tickCount` asks for, or without a left axis, the right
   * one's.
   *
   * Where its values are all zero, it has a tick at zero alone, and without
   * values, as while its series are all hidden, none: the left y axis then
   * shows only its line, unless the ends it's given say how far it runs. With
   * no values other than zero on either side, it runs from 0 to 1.
   *
   * With series measured on the right too, hidden or shown, it puts zero at the
   * same height as `rightYScale`, which tells how. With every series measured
   * there, it places values as `rightYScale` does, unless the left y axis is
   * given both of its ends. Without a left y axis, the right one's ends hold
   * here, as long as no series is measured on the right.
   *
   * In a horizontal bar chart, it places the data instead, as `xScale` does
   * on categories, and its `type` is `'category'`: called with a datum's
   * index, it gives the y of the middle of its band, the bands edge to edge
   * down the plot, the first datum's at the top. Its `ticks` are a tick per
   * datum, its value the datum's index, or where the y axes' labels would run
   * into each other, at every second, third… datum whose label shows, from
   * the top, as many as have room one above another.
   */
  abstract readonly yScale: Signal<AxisScale>

  /**
   * Places values along y for the series measured on the right, with
   * `yAxis="right"`, as `yScale` does for those on the left: it spans the
   * `spans` of the visible ones, and zero, rounded out to round ticks, or runs
   * between the ends the right y axis, `<mira-y-axis position="right">`, is
   * given. Its `ticks` are where that axis puts its labels: about 5 of them,
   * or about as many as its `tickCount` asks for, or without one, the left
   * axis'.
   *
   * Zero is at the same height on both y scales. Where each side's own ticks
   * put it there already, as when the values on both sides are all above
   * zero, each side keeps them. Otherwise both take as many steps below zero,
   * and as many above it, each side a round step of its own, so each tick on
   * the right lines up with one on the left: about as many in all as the two
   * y axes' `tickCount` ask for on average, laid out so that the side whose
   * values fill less of the height fills as much of it as it can.
   *
   * A side whose y axis is given an end, or leaves zero out, stays as that puts
   * it, and the other side puts its zero at the same height, with round ticks
   * of its own that line up there alone, however little room that leaves its
   * values. It can't where the first side has no zero on it, or no room on a
   * side of zero where the other has values: each side then has zero at a
   * height of its own, as with ends given on both.
   *
   * A side whose values are all zero has a tick at zero alone, and one without
   * values, as while its series are all hidden, none: its y axis then shows
   * only its line, and the grid draws its lines across at the right scale's
   * ticks while the left one has no tick but at zero. Such a side still puts
   * zero at the height of the other side's, and ends at 1, or at -1, on the
   * longer of its two sides of zero. With no values other than zero on either
   * side, both run from 0 to 1.
   *
   * While no series is measured on the right, hidden or shown, it places
   * values as `yScale` does, so a right y axis then repeats the left one, and
   * a layer of your own can read it in any chart. A right y axis given both of
   * its ends runs between them instead, as for the same values in another
   * unit. In a horizontal bar chart, where every series is measured along x,
   * it's `yScale`.
   */
  abstract readonly rightYScale: Signal<AxisScale>

  /**
   * Places the data along x. On categories, called with a datum's index, it
   * gives its x: a point spread from edge to edge of the plot in a line or an
   * area chart, or in its middle for a single datum, and the middle of its band
   * in a chart with bands. Find a datum's index by its label, with
   * `labels().indexOf()`. Its `ticks` are a tick per datum, its value the
   * datum's index, or where the x axis' labels would run into each other, at
   * every second, third… datum whose label shows, from the first, as many as
   * have room beside one another: `positions` has every datum's x either way.
   * On a number axis, `<mira-x-axis type="number">`, called with a value, it
   * gives its x: from the data's lowest value at the left edge of the plot to
   * their highest at its right edge, exactly, or a single value in the middle,
   * and 0 to 1 with none. An end the axis is given, its `min` or its `max`, is
   * at the edge instead, and a value past it maps past the plot. Its `ticks`
   * are about `tickCount` round values between the two, none without a value
   * where an end isn't given, or the axis' `ticks` between them; where the x
   * axis' labels would run into each other, fewer round values, or every
   * second, third… of the axis' own. The x axis puts its labels at the ticks,
   * and the grid its lines down. Its `invert` gives the value at an x, on
   * categories an index with a fraction; the datum under the pointer is
   * `activeIndex`.
   *
   * In a horizontal bar chart, it places the values of the series instead,
   * from the left edge of the plot to its right edge, as `yScale` does in
   * other charts: it spans the `spans` of the visible series, and zero,
   * rounded out to about 5 round ticks, or about as many as the x axis'
   * `tickCount` asks for, or fewer where its labels would run into each
   * other, or runs between the ends the x axis is given. It has a tick at
   * zero alone where the values are all zero, and none without values,
   * unless the ends it's given say how far it runs; with no values other than
   * zero, and no such ends, it runs from 0 to 1.
   */
  abstract readonly xScale: Signal<AxisScale>

  /**
   * The x of each datum, in the order of the data: its index placed by
   * `xScale` on categories, and its value on a number axis, where a datum
   * without a number or a date under the x axis' `dataKey` has null, and one
   * past an end the axis is given is past the plot, not drawn. In a
   * horizontal bar chart, the y of each datum: its index placed by `yScale`.
   */
  abstract readonly positions: Signal<ReadonlyArray<number | null>>

  /**
   * The label of each datum, in the order of the data: its value under the x
   * axis' `dataKey`, or without one, its index, as the axis' `labelFormat`
   * writes it, or else its `tickFormat`. Without either, the value as it is,
   * "0", "1"… for the indexes, and on a number axis, a number in the app's
   * locale. Empty where the datum has no value there. In a horizontal bar
   * chart, its value under the `dataKey` of the y axis instead, the left
   * one's, or else the right one's, as that axis' `tickFormat` writes it.
   */
  abstract readonly labels: Signal<readonly string[]>

  /**
   * The category of each datum, in the order of the data: what `labels` write,
   * as it is in the data, and the index without a `dataKey`. Each axis that
   * marks them writes them at its ticks. It means nothing on a number axis.
   *
   * @internal
   */
  abstract readonly categories: Signal<readonly unknown[]>

  /**
   * What writes the values measured on each side as text, for a series without
   * a `valueFormat` of its own: the `tickFormat` of the axis that marks them,
   * or where that has none, numbers in the app's locale. In a horizontal bar
   * chart, the x axis marks them.
   *
   * @internal
   */
  abstract readonly valueFormats: Signal<
    Readonly<Record<YAxisPosition, (value: number) => string>>
  >

  /**
   * The width of each datum's band, centered on its x; in a horizontal bar
   * chart, its height, centered on its y. Only a chart with a band per datum
   * has it, as the bar chart does: in a line or an area chart, where each
   * datum is a point, it's undefined. Read it as `bandwidth?.()`.
   */
  abstract readonly bandwidth?: Signal<number>

  /**
   * How far the series are on their way to where the chart's latest values put
   * them, eased, from 0 to 1. A move starts as the `spans` change, the values
   * and the series drawn: it's 0 until the move's first frame, with the series
   * where they were drawn as the values changed, and 1 once they're there,
   * `--mira-animation-duration` later. It's 1 between moves, and at once where
   * the chart puts the series straight in place: on the first render, as it
   * resizes or is laid out again, as when its legend takes its room, or a
   * margin, an axis' ends or its ticks change, with the chart's `animated` off
   * and on the server. With `--mira-animation-duration` at 0s or under reduced
   * motion, it's 1 before the page is painted. A series coming into the chart,
   * a line drawing in, an area opening or a bar growing, is an animation of its
   * own, in CSS, and isn't counted here. A layer of your own that moves along
   * with the series draws what it shows `animationProgress()` of the way from
   * where it drew it as the values changed to where it goes now.
   */
  abstract readonly animationProgress: Signal<number>

  /**
   * Where the pointer last moved over the svg, in its px, over the margins and
   * the axes too; null before it comes and once it's left. Where a finger
   * lifts, or a pen, it stays, until a tap outside the chart, or until the
   * chart resizes; a scroll or a pinch that starts on the chart puts it back
   * where it was. It's placed again when the chart resizes under a pointer
   * that stays put, but not when the chart moves under it, as when the page
   * scrolls: then it waits for the pointer to move.
   */
  abstract readonly pointer: Signal<Point | null>

  /**
   * The index of the active datum: the one nearest the pointer along x, or
   * down y in a horizontal bar chart, the first in the data on a tie, while
   * the pointer is on the plot; null while there's none. On a number axis,
   * it's one with a position between the axis' ends and a value in a visible
   * series: a datum with nothing to show isn't found. It follows the data and
   * the size as they change under a pointer that stays put.
   */
  abstract readonly activeIndex: Signal<number | null>

  /**
   * The active datum, the one at `activeIndex`: its index, its row, its place
   * and its label; null while there's none.
   */
  abstract readonly active: Signal<ActiveDatum | null>
}
