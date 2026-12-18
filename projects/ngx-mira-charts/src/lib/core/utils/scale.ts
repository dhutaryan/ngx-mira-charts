import { clamp } from './clamp'
import { type Extent, isWithin } from './extent'
import { sameItems } from './same-items'

/**
 * A tick on an axis: its value, and its place in px within the chart's svg,
 * an x along the x axis or a y along the y axis.
 */
export type Tick = {
  readonly value: number
  readonly offset: number
}

/**
 * Where values go along one of the chart's axes. Called with a value, it
 * gives its place in px within the chart's svg: an x along the x axis, a y
 * along the y axis. On an axis of numbers the value is a number; on an axis
 * of categories it's a datum's index, its place in the data, and the scale
 * gives the datum's point, or the middle of its band.
 */
export type AxisScale = {
  /** The place of a value, in px. */
  (value: number): number
  /** What the axis lays out: categories, by their index, or numbers. */
  readonly type: 'category' | 'number'
  /**
   * The values at the axis' two ends, the lower one first. On categories,
   * the first datum's index and the last's, or half an index past them, at
   * the outer edges of their bands.
   */
  readonly domain: readonly [number, number]
  /**
   * The value at a place in px: the scale run backwards. On categories, an
   * index with a fraction, such as 1.5 halfway from the second datum to the
   * third; it falls before the first index or past the last at the outer
   * edges of bands and off the plot.
   */
  readonly invert: (offset: number) => number
  /**
   * The axis' ticks, each with its value and its place: on categories, a
   * tick at each datum, its value the datum's index, or where the labels of
   * the axis that lays the data out would run into each other, at every
   * second, third… datum whose label shows, from the first, as many as have
   * room.
   */
  readonly ticks: readonly Tick[]
}

/**
 * How a scale of categories lays its data out: a point per datum, or a band.
 *
 * @internal
 */
export type CategoryLayout = 'points' | 'bands'

/**
 * Maps a value from the domain onto the range, in a straight line.
 *
 * @internal
 */
export function linearScale(
  domain: Extent,
  range: Extent,
): (value: number) => number {
  const [d0, d1] = domain
  const [r0, r1] = range
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0)

  return (value) => r0 + (value - d0) * k
}

/**
 * A scale of numbers: the domain, from its lower end to its upper one, onto
 * the range in a straight line, with a tick at each of `tickValues` within
 * the domain, its ends included, and once at a value given twice. A domain
 * of a single value maps onto the middle of the range, where a single point
 * sits.
 *
 * @internal
 */
export function numberScale(
  domain: Extent,
  range: Extent,
  tickValues: readonly number[],
): AxisScale {
  const within = tickValues.filter((value) => isWithin(domain, value))

  return axisScale('number', domain, range, [...new Set(within)])
}

/**
 * The place of a value on a scale of numbers, kept between the scale's ends:
 * a value past one of them goes at that end. What d3-scale's clamp() does.
 *
 * @internal
 */
export function placeWithin(scale: AxisScale, value: number): number {
  const [min, max] = scale.domain

  return scale(clamp(value, min, max))
}

/**
 * A scale of categories by the data's indexes: `count` points from the start
 * of the range to its end, a single one in the middle; or the middles of
 * `count` bands of one width, edge to edge across the range. What d3-scale's
 * scalePoint and scaleBand give with no padding. It has a tick at each datum,
 * or at those of `tickIndexes` alone.
 *
 * @internal
 */
export function categoryScale(
  count: number,
  range: Extent,
  layout: CategoryLayout,
  tickIndexes: readonly number[] = Array.from(
    { length: count },
    (_, index) => index,
  ),
): AxisScale {
  const domain: Extent =
    layout === 'bands' ? [-0.5, count - 0.5] : [0, Math.max(0, count - 1)]

  return axisScale('category', domain, range, tickIndexes)
}

/**
 * Whether two scales place values alike: of the same type, over the same
 * domain onto the same places, with the same ticks at the same places. As a
 * signal's `equal`, it keeps the scale there is when one is worked out again
 * with nothing changed, as when an axis measures its labels again, so what
 * reads it, a move of the series among it, runs on.
 *
 * @internal
 */
export function sameScale(a: AxisScale, b: AxisScale): boolean {
  const [low, high] = a.domain
  const placedTicks = ({ ticks }: AxisScale): number[] =>
    ticks.flatMap(({ value, offset }) => [value, offset])

  return (
    a.type === b.type &&
    sameItems(a.domain, b.domain) &&
    a(low) === b(low) &&
    a(high) === b(high) &&
    sameItems(placedTicks(a), placedTicks(b))
  )
}

/**
 * The index of the position nearest `offset`, along either axis, the first
 * one on a tie; null where there's none. The positions may come in any
 * order, as data along a number axis may, and a null one is passed over.
 *
 * @internal
 */
export function nearestIndex(
  positions: ReadonlyArray<number | null>,
  offset: number,
): number | null {
  const nearest = positions.reduce<{ index: number; distance: number } | null>(
    (found, position, index) => {
      if (position === null) return found

      const distance = Math.abs(position - offset)

      return found === null || distance < found.distance
        ? { index, distance }
        : found
    },
    null,
  )

  return nearest?.index ?? null
}

// The scale as a function, with what an axis tells about it. A domain of a
// single value maps onto the middle of the range; back, the whole range maps
// onto that value, as a straight line from the range onto it does.
function axisScale(
  type: AxisScale['type'],
  domain: Extent,
  range: Extent,
  tickValues: readonly number[],
): AxisScale {
  const middle = (range[0] + range[1]) / 2
  // A function of its own, which takes the scale's members.
  const place: (value: number) => number =
    domain[0] === domain[1] ? () => middle : linearScale(domain, range)
  const invert = linearScale(range, domain)
  const ticks = tickValues.map<Tick>((value) => ({
    value,
    offset: place(value),
  }))

  return Object.assign(place, {
    type,
    domain,
    invert,
    ticks,
  })
}
