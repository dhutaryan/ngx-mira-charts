import type { Signal } from '@angular/core'

import type { MiraSeries } from '../series'
import type { ChartDatum, ChartSize } from '../types'
import type { Point } from '../utils/path'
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

/**
 * What the parts of a chart with an x and a y axis, its layers, its tooltip
 * and its legend, draw by: the data, the series, the size, the plot area, the
 * scales, the labels along x, and the pointer and the datum under it. Every
 * kind of chart provides itself under it, with `provideCartesianChart`, and
 * the library's own parts inject it: they can't import the chart, which
 * imports the axes to leave room for them. The way Angular Material's tabs
 * inject `MAT_TAB_GROUP`.
 *
 * @internal
 */
export abstract class CartesianContext {
  /** The rows to plot. */
  abstract readonly data: Signal<readonly ChartDatum[]>
  /** The series, of whatever kind, in the order they're written, hidden too. */
  abstract readonly series: Signal<readonly MiraSeries[]>
  /** The series that aren't hidden, in the order they're written. */
  abstract readonly visibleSeries: Signal<readonly MiraSeries[]>
  /** The size the chart draws at, in px. */
  abstract readonly size: Signal<ChartSize>
  /** Where the series are drawn. */
  abstract readonly plot: Signal<PlotArea>
  /** Maps a value to its y. */
  abstract readonly yScale: Signal<(value: number) => number>
  /** Round values over the y scale, for the y axis and the grid to mark. */
  abstract readonly yTicks: Signal<readonly Tick[]>
  /** The x of each datum, in the order of the data. */
  abstract readonly xPositions: Signal<readonly number[]>
  /** The label of each datum along x, in the order of the data. */
  abstract readonly xLabels: Signal<readonly string[]>
  /**
   * The width of each datum's band along x, centered on its x. Only a chart
   * with a band per datum has it, as the bar chart does: in a line chart, each
   * datum is a point.
   */
  abstract readonly xBandwidth?: Signal<number>
  /** Where the pointer last moved over the svg, in its px, or null. */
  abstract readonly pointer: Signal<Point | null>
  /** The index of the datum under the pointer, or null. */
  abstract readonly activeIndex: Signal<number | null>
  /** The datum under the pointer and where it is, or null. */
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
