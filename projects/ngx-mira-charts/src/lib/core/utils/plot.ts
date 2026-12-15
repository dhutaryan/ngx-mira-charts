import type { PlotArea } from '../types'
import type { Point } from './path'

// How far past an edge of the plot still counts as on it, in px: the place of
// a value right at an end of its axis can miss the edge by the noise of
// floating point, and what's past it by less than that shows no difference.
const SLACK = 0.5

/**
 * Whether a point is on the plot, its edges included, give or take half a px.
 *
 * @internal
 */
export function isOnPlot(
  { x, y }: Point,
  { left, top, width, height }: PlotArea,
): boolean {
  return (
    x >= left - SLACK &&
    x <= left + width + SLACK &&
    y >= top - SLACK &&
    y <= top + height + SLACK
  )
}

/**
 * Whether a line or an area through the points runs past the top of the plot or
 * its bottom: at one of them, or where an area rests under it, at its `base`.
 * Past a side, its path is cut as it's made.
 *
 * @internal
 */
export function runsPastPlot(
  points: ReadonlyArray<(Point & { readonly base?: number }) | null>,
  { top, height }: PlotArea,
): boolean {
  const isPast = (y: number): boolean =>
    y < top - SLACK || y > top + height + SLACK

  return points.some(
    (point) => point !== null && [point.y, point.base ?? point.y].some(isPast),
  )
}
