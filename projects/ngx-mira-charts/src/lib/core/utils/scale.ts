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
   * tick at each datum, its value the datum's index.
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
 * Two ends of a stretch of numbers: values for a domain, px for a range.
 *
 * @internal
 */
export type Extent = readonly [number, number]

/**
 * Round ticks over a domain, and the domain rounded out to them.
 *
 * @internal
 */
export type LinearTicks = {
  readonly domain: Extent
  readonly ticks: readonly number[]
}

// Where a raw step moves up to the next round one: 1, 2, 5 or 10 times a
// power of ten, whichever is closest. The thresholds of d3-array's ticks().
const E10 = Math.sqrt(50)
const E5 = Math.sqrt(10)
const E2 = Math.sqrt(2)

// Rounding the domain out can change the step, which rounds it out again.
// d3-scale's nice() gives up after as many rounds.
const MAX_NICE_ROUNDS = 10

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
 * Picks about `count` ticks on round values (1, 2 or 5 times a power of ten
 * apart) and rounds the domain out to them, so the axis starts and ends on a
 * tick. A domain of a single value widens to that value plus one.
 *
 * @internal
 */
export function linearTicks([min, max]: Extent, count: number): LinearTicks {
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return { domain: [0, 1], ticks: [] }
  }

  let domain: Extent = max > min ? [min, max] : [min, min + 1]
  let increment = 0

  for (let round = 0; round < MAX_NICE_ROUNDS; round++) {
    const next = tickIncrement(domain, count)

    if (next === increment) break

    increment = next
    domain = roundOut(domain, increment)
  }

  return { domain, ticks: ticksBetween(domain, increment) }
}

/**
 * About `count` round values within the domain, from its lower end to its
 * upper one, 1, 2 or 5 times a power of ten apart, as `linearTicks` picks
 * them, but without rounding the domain out: an end has a tick only where
 * it's round. With fewer than 2 asked for, a domain with no round value in
 * it gets ticks twice as close instead of none. A domain of a single value
 * has a tick at that value, and one that isn't finite has none. What
 * d3-array's ticks() gives for a count of 1 or more.
 *
 * @internal
 */
export function ticksWithin([min, max]: Extent, count: number): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return []

  if (min === max) return [min]

  const ticks = ticksBetween([min, max], tickIncrement([min, max], count))
  const asked = Math.max(1, count || 1)

  return ticks.length || asked >= 2 ? ticks : ticksWithin([min, max], asked * 2)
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
  const [min, max] = domain
  const within = tickValues.filter((value) => value >= min && value <= max)

  return axisScale('number', domain, range, [...new Set(within)])
}

/**
 * A scale of categories by the data's indexes, with a tick at each datum:
 * `count` points from the start of the range to its end, a single one in the
 * middle; or the middles of `count` bands of one width, edge to edge across
 * the range. What d3-scale's scalePoint and scaleBand give with no padding.
 *
 * @internal
 */
export function categoryScale(
  count: number,
  range: Extent,
  layout: CategoryLayout,
): AxisScale {
  const domain: Extent =
    layout === 'bands' ? [-0.5, count - 0.5] : [0, Math.max(0, count - 1)]

  return axisScale(
    'category',
    domain,
    range,
    Array.from({ length: count }, (_, index) => index),
  )
}

/**
 * The index of the position nearest `x`, the first one on a tie; null where
 * there's none. The positions may come in any order, as data along a number
 * axis may, and a null one is passed over.
 *
 * @internal
 */
export function nearestIndex(
  positions: ReadonlyArray<number | null>,
  x: number,
): number | null {
  const nearest = positions.reduce<{ index: number; distance: number } | null>(
    (found, position, index) => {
      if (position === null) return found

      const distance = Math.abs(position - x)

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

/*
 * The step between round ticks as a whole number: the step itself when it's
 * 1 or more, minus its inverse when it's less (-10 for 0.1). Whole numbers
 * keep the ticks exact: 3 / 10 is 0.3, where 3 * 0.1 is 0.30000000000000004.
 * The same rule as d3-array's tickIncrement().
 */
function tickIncrement([min, max]: Extent, count: number): number {
  const raw = (max - min) / Math.max(1, count || 1)
  const power = Math.floor(Math.log10(raw))
  const error = raw / 10 ** power
  const factor = error >= E10 ? 10 : error >= E5 ? 5 : error >= E2 ? 2 : 1

  return power >= 0 ? factor * 10 ** power : -(10 ** -power) / factor
}

function roundOut([min, max]: Extent, increment: number): Extent {
  if (increment > 0) {
    return [
      Math.floor(min / increment) * increment,
      Math.ceil(max / increment) * increment,
    ]
  }

  const inverse = -increment

  return [
    Math.floor(min * inverse) / inverse,
    Math.ceil(max * inverse) / inverse,
  ]
}

// A tick at each whole number of steps from zero that's within the two ends:
// the number times the step, or over its inverse, as `tickIncrement` gives
// it. The numbers at the ends are rounded, then moved in where that took them
// past an end, as d3-array's ticks() does: rounded up, -0.0006 * 5000 makes
// -2, as the product is -2.9999999999999996, and the tick at the end would go.
// Each tick is made from the first number plus the ticks before it, so a
// first number of -0 still makes a tick of 0, which reads "0", not "-0".
function ticksBetween([min, max]: Extent, increment: number): number[] {
  const inverse = -increment
  const tickAt = (steps: number): number =>
    increment > 0 ? steps * increment : steps / inverse
  const stepsAt = (value: number): number =>
    increment > 0 ? value / increment : value * inverse
  const nearMin = Math.round(stepsAt(min))
  const nearMax = Math.round(stepsAt(max))
  const lowestSteps = tickAt(nearMin) < min ? nearMin + 1 : nearMin
  const highestSteps = tickAt(nearMax) > max ? nearMax - 1 : nearMax

  // With no tick within the ends, `highestSteps` is `lowestSteps` less one.
  return Array.from({ length: highestSteps - lowestSteps + 1 }, (_, before) =>
    tickAt(lowestSteps + before),
  )
}
