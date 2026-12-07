/**
 * One row of a chart's data. Axes and series read their values from it by
 * key, so any object will do: `{ hour: '12:00', solar: 4.1 }`.
 */
export type ChartDatum = object

/** The size a chart draws at, in px. */
export type ChartSize = {
  readonly width: number
  readonly height: number
}

/**
 * The room between the edges of a chart and what it draws, in px. A legend
 * sits right at the chart's edge, outside the margin.
 */
export type ChartMargin = {
  top: number
  right: number
  bottom: number
  left: number
}

/**
 * The rectangle a chart draws in: the chart less its margin, and the room
 * its axes and its legend take where it has them; in px within the chart's
 * svg.
 */
export type PlotArea = {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}
