import type { Signal } from '@angular/core'

import type { MiraSeries } from '../series'
import type { ChartDatum, ChartSize } from '../types'
import type { Point } from '../utils/path'
import type { Span } from '../utils/stack'
import type { LegendPosition } from './legend'

/**
 * The rectangle the series are drawn in: the chart less its margin and the
 * room its axes and its legend take, in px within the chart's svg.
 */
export type PlotArea = {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** A tick on the y axis: its value, and its y in px within the chart's svg. */
export type Tick = {
  readonly value: number
  readonly offset: number
}

/** The datum under the pointer, and where it is. */
export type ActiveDatum = {
  /** Its index in the data. */
  readonly index: number
  /** The row itself. */
  readonly datum: ChartDatum
  /** Its x in px within the chart's svg. */
  readonly x: number
  /** Its label along x. */
  readonly label: string
}

/**
 * About how many ticks the y scale aims for, unless the y axis asks for
 * another number.
 *
 * @internal
 */
export const DEFAULT_TICK_COUNT = 5

// A class of its own rather than the chart's: the library's parts can't
// import the chart, which imports the axes to leave them room. The way
// Angular Material's tabs inject `MAT_TAB_GROUP`.
/**
 * What a chart with an x and a y axis tells the parts in it: its data and
 * series, its size and plot area, its scales, the labels along x, and the
 * pointer and the datum under it. Every kind of chart provides itself under
 * it, and the library's own parts inject it. Inject it in a part of your own:
 * a layer that draws in the chart's svg (`MiraChartLayer`), or a component
 * that shows something in HTML over it.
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
   * chart draws, and fits its y scale to.
   */
  abstract readonly visibleSeries: Signal<readonly MiraSeries[]>

  /**
   * Where the values of each visible series sit along y: a `Span` per datum,
   * in the order of the data, which `yScale` places. A series without a
   * `stackId` runs from zero to each value, and has a null span where it has
   * none. Series with the same `stackId` stack in the order they're written:
   * a value above zero rests on the end of the last one above zero before
   * it, and a value below zero on the last one below zero.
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
   * `var(--_mira-palette-color-1)` and on, the palette's custom properties.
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
   * Maps a value to its y, from the bottom of the plot to its top. It spans
   * the `spans` of the visible series, their stacks included, and zero,
   * rounded out to round ticks, or 0 to 1 where there are none: a value past
   * either end maps past the plot.
   */
  abstract readonly yScale: Signal<(value: number) => number>

  /**
   * Round values over the y scale, each with its y: where the y axis puts its
   * labels and the grid its lines. About 5 of them, or about as many as the y
   * axis' `tickCount` asks for.
   */
  abstract readonly yTicks: Signal<readonly Tick[]>

  /**
   * The x of each datum, in the order of the data: in a line or an area chart
   * a point, spread from edge to edge of the plot, or in its middle for a
   * single datum; in a chart with bands, the middle of its band.
   */
  abstract readonly xPositions: Signal<readonly number[]>

  /**
   * The label of each datum along x, in the order of the data: its value under
   * the x axis' `dataKey`, as text, or empty where it has none. Without an x
   * axis or its `dataKey`, the datum's index: "0", "1"…
   */
  abstract readonly xLabels: Signal<readonly string[]>

  /**
   * The width of each datum's band, centered on its x. Only a chart with a
   * band per datum has it, as the bar chart does: in a line or an area chart,
   * where each datum is a point, it's undefined. Read it as `xBandwidth?.()`.
   */
  abstract readonly xBandwidth?: Signal<number>

  /**
   * How far the series are on their way to where the chart's latest values
   * put them, eased, from 0 to 1. A move starts as the `spans` change, the
   * values and the series drawn: it's 0 until the move's first frame, with
   * the series where they were drawn as the values changed, and 1 once
   * they're there, `--mira-animation-duration` later. It's 1 between moves,
   * and at once where the chart puts the series straight in place: on the
   * first render, as it resizes or is laid out again, as when its legend
   * takes its room or a margin or the ticks change, with the chart's
   * `animated` off and on the server. With `--mira-animation-duration` at 0s
   * or under reduced motion, it's 1 before the page is painted. A series
   * coming into the chart, a line drawing in, an area opening or a bar
   * growing, is an animation of its own, in CSS, and isn't counted here. A
   * layer of your own that moves along with the series draws what it shows
   * `animationProgress()` of the way from where it drew it as the values
   * changed to where it goes now.
   */
  abstract readonly animationProgress: Signal<number>

  /**
   * Where the pointer last moved over the svg, in its px, over the margins and
   * the axes too; null before it comes and once it's left. It's placed again
   * when the chart resizes under a pointer that stays put, but not when the
   * chart moves under it, as when the page scrolls: then it waits for the
   * pointer to move.
   */
  abstract readonly pointer: Signal<Point | null>

  /**
   * The index of the active datum: the one nearest the pointer along x, while
   * the pointer is on the plot; null while there's none. It follows the data
   * and the size as they change under a pointer that stays put.
   */
  abstract readonly activeIndex: Signal<number | null>

  /**
   * The active datum, the one at `activeIndex`: its index, its row, its x and
   * its label; null while there's none.
   */
  abstract readonly active: Signal<ActiveDatum | null>
}

/**
 * The legend as the chart sees it: the edge it sits along, and the room it
 * takes there. The legend provides itself under it, so the chart finds it
 * without importing it, and an app without a legend doesn't ship one.
 *
 * @internal
 */
export abstract class ChartLegend {
  /** The edge of the chart the legend sits along. */
  abstract readonly position: Signal<LegendPosition>
  /** The room it takes from the chart along that edge, in px. */
  abstract readonly room: Signal<number>
}
