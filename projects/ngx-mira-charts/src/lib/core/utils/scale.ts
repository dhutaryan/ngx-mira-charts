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

// How many steps two y axes on the same steps take in all, at the fewest and
// at the most, for each tick their count asks for, rounded up: 4 to 8 for 5,
// about as many as `linearTicks` gives one axis, 4 to 7.
const FEWEST_STEPS_PER_TICK = 0.7
const MOST_STEPS_PER_TICK = 1.5

// How far over a round step a raw one can be, as a share of it, and still
// take it: noise, as in 0.30000000000000004 / 3, doesn't double the step.
const ROUND_STEP_TOLERANCE = 1e-9

// Whole steps below zero and above it.
type ZeroSteps = {
  readonly below: number
  readonly above: number
}

// Zero at the bottom, as on a side with no values other than zero beside
// another such side: the domain runs from 0 to 1.
const ZERO_AT_THE_BOTTOM: ZeroSteps = { below: 0, above: 1 }

// Values laid out on whole steps below zero and above it: the step, as
// `tickIncrement` gives it, and the share of the axis' height they fill.
type StepLayout = ZeroSteps & {
  readonly increment: number
  readonly filled: number
}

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
 * Round ticks for the two y axes, the left one and the right one, each over
 * its values' extent, which holds zero, with zero at the same height on both.
 * Where `linearTicks` already puts it there, as when the values on both
 * sides are all above zero, each side keeps those ticks, as many as its own
 * count asks for. Otherwise both sides take the same number of steps below
 * zero, and the same number above it, so each tick on one side lines up with
 * one on the other. Each side takes the smallest round step, 1, 2 or 5 times
 * a power of ten, that holds its values. In all, they take about as many
 * steps as `linearTicks` gives for the two counts on average, laid out so
 * that the side whose values fill less of the height fills as much of it as
 * it can; on a tie, with fewer steps, then with fewer below zero.
 *
 * A side with no values other than zero has no round ticks to take: its
 * domain puts zero at the same height as the other side's, the longer of its
 * two sides of zero 1 long, and it has a tick at zero alone where its values
 * are all zero, and none without values, an extent of null. With no values
 * other than zero on either side, both run from 0 to 1.
 *
 * @internal
 */
export function zeroAlignedTicks(
  left: Extent | null,
  right: Extent | null,
  leftCount: number,
  rightCount: number,
): { left: LinearTicks; right: LinearTicks } {
  if (!beyondZero(left)) {
    if (!beyondZero(right)) {
      return {
        left: zeroSide(ZERO_AT_THE_BOTTOM, left),
        right: zeroSide(ZERO_AT_THE_BOTTOM, right),
      }
    }

    const rightOwn = linearTicks(right, rightCount)

    return { left: zeroSide(stepsAroundZero(rightOwn), left), right: rightOwn }
  }

  const leftOwn = linearTicks(left, leftCount)

  if (!beyondZero(right)) {
    return { left: leftOwn, right: zeroSide(stepsAroundZero(leftOwn), right) }
  }

  const rightOwn = linearTicks(right, rightCount)

  if (
    shareBelowZero(stepsAroundZero(leftOwn)) ===
    shareBelowZero(stepsAroundZero(rightOwn))
  ) {
    return { left: leftOwn, right: rightOwn }
  }

  const count = (askedCount(leftCount) + askedCount(rightCount)) / 2

  return sharedStepTicks(left, right, count)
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
  const asked = askedCount(count)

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

/*
 * The step between round ticks as a whole number: the step itself when it's
 * 1 or more, minus its inverse when it's less (-10 for 0.1). Whole numbers
 * keep the ticks exact: 3 / 10 is 0.3, where 3 * 0.1 is 0.30000000000000004.
 * The same rule as d3-array's tickIncrement().
 */
function tickIncrement([min, max]: Extent, count: number): number {
  const raw = (max - min) / askedCount(count)
  const power = Math.floor(Math.log10(raw))
  const error = raw / 10 ** power
  const factor = error >= E10 ? 10 : error >= E5 ? 5 : error >= E2 ? 2 : 1

  return incrementOf(factor, power)
}

// A count of ticks as the ticks take it: one for a count below one, or one
// that isn't a finite number.
function askedCount(count: number): number {
  return Number.isFinite(count) ? Math.max(1, count) : 1
}

// The smallest round step that's `raw` or more, as `tickIncrement` gives a
// step, give or take `ROUND_STEP_TOLERANCE`.
function roundIncrement(raw: number): number {
  const power = Math.floor(Math.log10(raw))
  const error = raw / 10 ** power
  const factor =
    [1, 2, 5].find((round) => error <= round * (1 + ROUND_STEP_TOLERANCE)) ?? 10

  return incrementOf(factor, power)
}

// A step of `factor` times ten to the `power`, as `tickIncrement` gives it.
function incrementOf(factor: number, power: number): number {
  return power >= 0 ? factor * 10 ** power : -(10 ** -power) / factor
}

// The value `steps` steps from zero: the steps times the step, or over its
// inverse, as `tickIncrement` gives it: 3 / 10, not 3 * 0.1.
function tickAt(steps: number, increment: number): number {
  return increment > 0 ? steps * increment : steps / -increment
}

// Whether a side has values other than zero: its extent, which holds zero,
// holds more than a single value.
function beyondZero(extent: Extent | null): extent is Extent {
  return extent !== null && extent[1] > extent[0]
}

// The steps below zero and above it in a side's own ticks. Zero is one of
// them: the extent holds it, and the domain is rounded out to whole steps.
function stepsAroundZero({ ticks }: LinearTicks): ZeroSteps {
  return {
    below: ticks.filter((tick) => tick < 0).length,
    above: ticks.filter((tick) => tick > 0).length,
  }
}

// The share of the height below zero. Shares of whole numbers of steps that
// are the same fraction divide to the same number, so they compare exactly.
function shareBelowZero({ below, above }: ZeroSteps): number {
  return below / (below + above)
}

// A side with no values other than zero, beside the other side's steps: a
// domain that puts zero at the share of the height they put it, the longer
// of the two sides of zero 1 long, and a tick at zero where the side's
// values are all zero, or none where it has none. `0 -` keeps a start with no
// steps below zero at 0, where `-` alone would make it -0.
function zeroSide(
  { below, above }: ZeroSteps,
  extent: Extent | null,
): LinearTicks {
  const longer = Math.max(below, above)

  return {
    domain: [0 - below / longer, above / longer],
    ticks: extent === null ? [] : [0],
  }
}

// Both sides on the same steps below zero and above it, as many in all as
// `count`, 1 or more, asks for, from `FEWEST_STEPS_PER_TICK` to
// `MOST_STEPS_PER_TICK` times it: the layout whose emptier side is fullest,
// and of those, the first, with the fewest steps, then the fewest below
// zero. One step below zero at least, and one above it: a side has values
// below zero and a side has values above it, or `linearTicks` would have put
// zero at the bottom of both, or at the top.
function sharedStepTicks(
  left: Extent,
  right: Extent,
  count: number,
): { left: LinearTicks; right: LinearTicks } {
  const fewest = Math.ceil(count * FEWEST_STEPS_PER_TICK)
  const most = Math.ceil(count * MOST_STEPS_PER_TICK)
  const [bestLeft, bestRight] = Array.from(
    { length: most - fewest + 1 },
    (_, more) => fewest + more,
  )
    .flatMap((steps) =>
      Array.from({ length: steps - 1 }, (_, before) => ({
        below: before + 1,
        above: steps - before - 1,
      })),
    )
    .map((steps) => [layoutOn(left, steps), layoutOn(right, steps)] as const)
    // `most` is 2 or more, so there's a step below zero and one above it.
    .reduce((best, pair) =>
      emptierFill(pair) > emptierFill(best) ? pair : best,
    )

  return { left: ticksOn(bestLeft), right: ticksOn(bestRight) }
}

// A side's values on whole steps below zero and above it, one or more of
// each, with the smallest round step that holds them.
function layoutOn([min, max]: Extent, steps: ZeroSteps): StepLayout {
  const { below, above } = steps
  const increment = roundIncrement(Math.max(-min / below, max / above))
  const filled = (max - min) / tickAt(below + above, increment)

  return { below, above, increment, filled }
}

// The share of the height the values fill on the side they fill less of.
function emptierFill([left, right]: readonly [StepLayout, StepLayout]): number {
  return Math.min(left.filled, right.filled)
}

// The domain and the ticks of steps below zero and above it.
function ticksOn({ below, above, increment }: StepLayout): LinearTicks {
  const domain: Extent = [-tickAt(below, increment), tickAt(above, increment)]

  return { domain, ticks: ticksBetween(domain, increment) }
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
  const stepsAt = (value: number): number =>
    increment > 0 ? value / increment : value * -increment
  const nearMin = Math.round(stepsAt(min))
  const nearMax = Math.round(stepsAt(max))
  const lowestSteps = tickAt(nearMin, increment) < min ? nearMin + 1 : nearMin
  const highestSteps = tickAt(nearMax, increment) > max ? nearMax - 1 : nearMax

  // With no tick within the ends, `highestSteps` is `lowestSteps` less one.
  return Array.from({ length: highestSteps - lowestSteps + 1 }, (_, before) =>
    tickAt(lowestSteps + before, increment),
  )
}
