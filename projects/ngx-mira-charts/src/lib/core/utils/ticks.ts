import { NOISE, withoutNoise } from './noise'
import { type Extent, holdsZero } from './scale'

/**
 * Round ticks over a domain, and the domain rounded out to them.
 *
 * @internal
 */
export type LinearTicks = {
  readonly domain: Extent
  readonly ticks: readonly number[]
}

/**
 * The ends an axis is given, `min` the lower one: exact, where its values' own
 * round out to a tick. Either can be left to the values, and so can both.
 *
 * @internal
 */
export type GivenEnds = {
  readonly min?: number
  readonly max?: number
}

/**
 * What an axis of values is laid out by: the values measured on it, and what
 * it's asked for.
 *
 * @internal
 */
export type ValueAxis = GivenEnds & {
  /** From the lowest of its values to the highest; null without any. */
  readonly extent: Extent | null
  /** About how many ticks to show. */
  readonly count: number
  /** Whether it takes in zero, where its values alone would leave it out. */
  readonly includeZero: boolean
}

// Where a raw step moves up to the next round one: 1, 2, 5 or 10 times a
// power of ten, whichever is closest. The thresholds of d3-array's ticks().
const E10 = Math.sqrt(50)
const E5 = Math.sqrt(10)
const E2 = Math.sqrt(2)

// Rounding the domain out can change the step, which rounds it out again.
// d3-scale's nice() gives up after as many rounds.
const MAX_NICE_ROUNDS = 10

// How far a domain reaches to either side of the only value it has, as a
// share of that value: from 19.8 to 24.2 around 22, before it's rounded out.
const ROOM_AROUND_ONE_VALUE = 0.1

// How many steps two y axes on the same steps take in all, at the fewest and
// at the most, for each tick their count asks for, rounded up: 4 to 8 for 5,
// about as many as `linearTicks` gives one axis, 4 to 7.
const FEWEST_STEPS_PER_TICK = 0.7
const MOST_STEPS_PER_TICK = 1.5

// How much closer together a side's ticks come where its values would have
// none beside them, as it puts its zero where the other side holds its own.
const CLOSER_BY = 1.5

// Whole steps below zero and above it.
type ZeroSteps = {
  readonly below: number
  readonly above: number
}

// Values laid out on whole steps below zero and above it: the step, as
// `tickIncrement` gives it, and the share of the axis' height they fill.
type StepLayout = ZeroSteps & {
  readonly increment: number
  readonly filled: number
}

/**
 * The ends an axis is given, the lower one as its `min`, whichever way round
 * they come. The same value for both isn't a range, and counts as none.
 *
 * @internal
 */
export function givenEnds(
  min: number | undefined,
  max: number | undefined,
): GivenEnds {
  if (min === undefined || max === undefined) return { min, max }

  if (min === max) return {}

  return { min: Math.min(min, max), max: Math.max(min, max) }
}

/**
 * Whether an axis is given both of its ends, so it runs between them whatever
 * its values, and without any.
 *
 * @internal
 */
export function isFixed(given: GivenEnds): given is Required<GivenEnds> {
  return given.min !== undefined && given.max !== undefined
}

/**
 * Picks about `count` ticks on round values (1, 2 or 5 times a power of ten
 * apart) over the values' extent, and rounds it out to them, so the axis
 * starts and ends on a tick. An end the axis is given stays exactly where it
 * is, with a tick only where it's round, and the values past it count for
 * nothing; with both given, there's nothing to round out: see `exactTicks`.
 * Values that are all the same go in the middle, with a tenth of the value to
 * either side of it, or 1 to either side of zero.
 *
 * @internal
 */
export function linearTicks(
  extent: Extent,
  count: number,
  given: GivenEnds = {},
): LinearTicks {
  if (!extent.every(Number.isFinite)) return { domain: [0, 1], ticks: [] }

  const { min, max } = given

  return ticksRoundedOut(
    domainOf(extent, given),
    count,
    (domain, increment) => {
      const [low, high] = roundOut(domain, increment)

      return [min ?? low, max ?? high]
    },
  )
}

/**
 * The ends of an axis that isn't rounded out, as a number axis along x: its
 * values' lowest and their highest, exactly, or the ends it's given, with
 * about `count` round ticks within. With an end given and no value beyond it,
 * nothing tells how far the axis runs: it runs for 1 from there, with a tick
 * only at a value right at that end. Without values or ends, it runs from 0 to
 * 1, with no ticks.
 *
 * @internal
 */
export function exactTicks(
  extent: Extent | null,
  count: number,
  given: GivenEnds,
): LinearTicks {
  const low = given.min ?? extent?.[0]
  const high = given.max ?? extent?.[1]
  const end = given.min ?? given.max

  // A single value, with no end given, is the whole axis.
  if (
    low !== undefined &&
    high !== undefined &&
    (low < high || end === undefined)
  ) {
    return { domain: [low, high], ticks: ticksWithin([low, high], count) }
  }

  const start = given.min ?? (end ?? 1) - 1
  const ticks = low === high && end !== undefined ? [end] : []

  return { domain: [start, start + 1], ticks }
}

/**
 * Round ticks for an axis of values by itself: those `linearTicks` gives over
 * its values, and zero where it takes it in, between the ends it's given.
 * Without values, it still has them where both of its ends are given, or one
 * is and zero is the other. Otherwise nothing tells how far it runs: it has a
 * tick at zero alone where its values are all zero, and none without values,
 * over a domain from 0 to 1, or from the end it's given.
 *
 * @internal
 */
export function valueTicks(axis: ValueAxis): LinearTicks {
  return ownTicks(axis) ?? bareTicks(axis, null)
}

/**
 * Round ticks for the two y axes, the left one and the right one, with zero
 * at the same height on both. Where the ticks each takes by itself already
 * put it there, as when the values on both sides are all above zero, each
 * side keeps those, as many as its own count asks for. Otherwise both sides
 * take the same number of steps below zero, and the same number above it, so
 * each tick on one side lines up with one on the other. Each side takes the
 * smallest round step, 1, 2 or 5 times a power of ten, that holds its values.
 * In all, they take about as many steps as `linearTicks` gives for the two
 * counts on average, laid out so that the side whose values fill less of the
 * height fills as much of it as it can; on a tie, with fewer steps, then with
 * fewer below zero.
 *
 * A side where nothing tells how far it runs, with no values other than zero,
 * has no round ticks to take: its domain puts zero at the same height as the
 * other side's, the longer of its two sides of zero 1 long, and it has a tick
 * at zero alone where its values are all zero, and none without values. With
 * no such height to take, as beside another such side, it runs from 0 to 1.
 *
 * A side that's given an end, or that leaves zero out, can't move its zero: it
 * keeps the ticks it takes by itself, and the other one puts its zero at the
 * same height, however little of it that leaves its values, with round ticks
 * of its own that line up at zero alone: about as many as its count asks for,
 * or up to half as many again, where values on a side of zero would have none
 * but zero's beside them. The other one keeps its own ticks too
 * where it can't: with no zero beside it, with values on a side of zero where
 * there's no room beside it, or where it can't move its zero either.
 *
 * @internal
 */
export function zeroAlignedTicks(
  left: ValueAxis,
  right: ValueAxis,
): { left: LinearTicks; right: LinearTicks } {
  const leftOwn = ownTicks(left)
  const rightOwn = ownTicks(right)

  if (leftOwn === null || rightOwn === null) {
    return {
      left: leftOwn ?? bareTicks(left, rightOwn),
      right: rightOwn ?? bareTicks(right, leftOwn),
    }
  }

  const leftValues = movableExtent(left)
  const rightValues = movableExtent(right)

  if (leftValues === null || rightValues === null) {
    return {
      left: followingTicks(leftValues, left.count, rightOwn) ?? leftOwn,
      right: followingTicks(rightValues, right.count, leftOwn) ?? rightOwn,
    }
  }

  if (shareBelowZero(leftOwn) === shareBelowZero(rightOwn)) {
    return { left: leftOwn, right: rightOwn }
  }

  const count = (askedCount(left.count) + askedCount(right.count)) / 2

  return sharedStepTicks(leftValues, rightValues, count)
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

// Round ticks over a domain, and the domain rounded out to them as `roundTo`
// does it, again while that changes the step.
function ticksRoundedOut(
  start: Extent,
  count: number,
  roundTo: (domain: Extent, increment: number) => Extent,
): LinearTicks {
  let domain = start
  let increment = 0

  for (let round = 0; round < MAX_NICE_ROUNDS; round++) {
    const next = tickIncrement(domain, count)

    if (next === increment) break

    increment = next
    domain = roundTo(domain, increment)
  }

  return { domain, ticks: ticksBetween(domain, increment) }
}

// What an axis lays out before it's rounded out: its values' extent, with an
// end it's given in place of theirs. Values that are all the same, or all past
// that end, leave nothing between the two: the domain then reaches out from the
// end, or from the one value, on each side that isn't given.
function domainOf([lowest, highest]: Extent, { min, max }: GivenEnds): Extent {
  const low = min ?? lowest
  const high = max ?? highest

  if (high > low) return [low, high]

  const from = min ?? max ?? low
  const room = Math.abs(from) * ROOM_AROUND_ONE_VALUE || 1

  return [min ?? from - room, max ?? from + room]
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
// step, give or take its `NOISE`.
function roundIncrement(raw: number): number {
  const power = Math.floor(Math.log10(raw))
  const error = raw / 10 ** power
  const factor = [1, 2, 5].find((round) => error <= round * (1 + NOISE)) ?? 10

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

// What an axis fits: its values, and zero where it takes it in, alone without
// values; null with neither.
function fittedExtent({ extent, includeZero }: ValueAxis): Extent | null {
  if (!includeZero) return extent

  const [lowest, highest] = extent ?? [0, 0]

  return [Math.min(lowest, 0), Math.max(highest, 0)]
}

// The same, for an axis that can put its zero anywhere; null for one that
// can't, as it's given an end, or leaves zero out.
function movableExtent(axis: ValueAxis): Extent | null {
  const values = fittedExtent(axis)

  return axis.min === undefined && axis.max === undefined && holdsZero(values)
    ? values
    : null
}

// The ticks an axis takes by itself; null where nothing tells how far it runs:
// without values, or with zeros alone, it runs between zero and an end it's
// given, if there is one apart from zero.
function ownTicks(axis: ValueAxis): LinearTicks | null {
  const { extent, count } = axis

  if (isFixed(axis)) return exactTicks(extent, count, axis)

  const values = fittedExtent(axis)
  const low = axis.min ?? 0
  const high = axis.max ?? 0
  const untold =
    extent === null ? high <= low : high === low && !beyondZero(extent)

  return values === null || untold ? null : linearTicks(values, count, axis)
}

// The ticks of a side that can move its zero, over `values`, which hold it,
// with zero at the height where the other side, which can't, has its own. Null
// for a side that can't move, with no `values`, and where there's no such
// height: with no zero in the other side's domain, or no room in it on a side
// of zero where there are values. However little room there is will do: bars
// that grow from two lines, and a line that dips under the other side's zero,
// would tell of values that aren't there, where short bars and a flat line
// don't. Where the values on a side of zero have no tick but zero's beside
// them, the ticks come closer, if that gives them one.
function followingTicks(
  values: Extent | null,
  count: number,
  { domain: lead }: LinearTicks,
): LinearTicks | null {
  if (values === null || !holdsZero(lead)) return null

  const times = Math.max(
    timesToReach(values[0], lead[0]),
    timesToReach(values[1], lead[1]),
  )

  if (times === Infinity) return null

  const asked = stretchedTicks(lead, times, count)

  if (marksValues(asked, values)) return asked

  const closer = stretchedTicks(lead, times, count * CLOSER_BY)

  return marksValues(closer, values) ? closer : asked
}

// Round ticks over a domain that holds zero, made so many times as long, with
// zero where it was. The longer side of zero is rounded out to a tick, and the
// shorter one goes along: rounded out too, it would take a whole step, and
// stretch the longer one for it.
function stretchedTicks(
  domain: Extent,
  times: number,
  count: number,
): LinearTicks {
  const longer = domain[1] >= -domain[0] ? 1 : 0
  const stretched = (by: number): Extent => [
    withoutNoise(domain[0] * by),
    withoutNoise(domain[1] * by),
  ]

  return ticksRoundedOut(stretched(times), count, (reached, increment) =>
    stretched(roundOut(reached, increment)[longer] / domain[longer]),
  )
}

// Whether each end of the values has a tick on its side of zero: an end at
// zero has zero's own.
function marksValues({ ticks }: LinearTicks, values: Extent): boolean {
  return values.every((end) =>
    ticks.some((tick) => Math.sign(tick) === Math.sign(end)),
  )
}

// How many times as long one side of zero, which ends at `end`, has to be to
// reach `value` on that side: none for a value at zero, and Infinity where the
// side has no length to stretch.
function timesToReach(value: number, end: number): number {
  return value === 0 ? 0 : Math.abs(value / end)
}

// Whether an axis has values other than zero.
function beyondZero(extent: Extent | null): boolean {
  return extent !== null && extent.some((end) => end !== 0)
}

// The share of the height below zero, in ticks with one at zero and at each
// end. Shares of whole numbers of steps that are the same fraction divide to
// the same number, so they compare exactly.
function shareBelowZero({ ticks }: LinearTicks): number {
  return ticks.filter((tick) => tick < 0).length / (ticks.length - 1)
}

// What an axis has where nothing tells how far it runs: a tick at zero where
// its values are all zero, or none without values. Its domain reaches out
// from the end it's given. Without one, it puts zero where the other side's
// ticks have it, the longer of its two sides of zero 1 long, or runs from 0
// to 1 with no such place to take.
function bareTicks(axis: ValueAxis, other: LinearTicks | null): LinearTicks {
  const ticks = axis.extent === null ? [] : [0]
  const end = axis.min ?? axis.max

  if (end !== undefined) return { domain: domainOf([end, end], axis), ticks }

  const beside = other?.domain ?? null
  const [low, high] = holdsZero(beside) ? beside : [0, 1]
  const longer = Math.max(-low, high)

  return { domain: [low / longer, high / longer], ticks }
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
