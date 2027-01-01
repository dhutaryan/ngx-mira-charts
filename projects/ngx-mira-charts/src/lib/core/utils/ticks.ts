import type { Extent } from './extent'
import {
  askedCount,
  roundOut,
  tickIncrement,
  ticksBetween,
} from './round-steps'

/**
 * The domain an axis runs over, and its ticks there, on round values. An end
 * of the domain is rounded out to a tick, but where the axis is given that end,
 * or isn't rounded out at all: see `exactTicks`.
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

// Rounding the domain out can change the step, which rounds it out again.
// d3-scale's nice() gives up after as many rounds.
const MAX_NICE_ROUNDS = 10

// How far a domain reaches to either side of the only value it has, as a
// share of that value: from 19.8 to 24.2 around 22, before it's rounded out.
const ROOM_AROUND_ONE_VALUE = 0.1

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
 * Whether an axis is given an end, either of the two or both.
 *
 * @internal
 */
export function hasEnd({ min, max }: GivenEnds): boolean {
  return min !== undefined || max !== undefined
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
  return ownTicks(axis) ?? bareTicks(axis)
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
 * Round ticks over a domain, and the domain rounded out to them as `roundTo`
 * does it, again while that changes the step.
 *
 * @internal
 */
export function ticksRoundedOut(
  start: Extent,
  count: number,
  roundTo: (domain: Extent, increment: number) => Extent,
): LinearTicks {
  // Rounding out across zero needs a step on each side. Asking for just
  // one keeps widening the domain and the step on every round.
  const [low, high] = start
  const asked = low < 0 && high > 0 ? Math.max(2, askedCount(count)) : count
  let domain = start
  let increment = 0

  for (let round = 0; round < MAX_NICE_ROUNDS; round++) {
    const next = tickIncrement(domain, asked)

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

/**
 * What an axis fits: its values, and zero where it takes it in, alone without
 * values; null with neither.
 *
 * @internal
 */
export function fittedExtent({
  extent,
  includeZero,
}: ValueAxis): Extent | null {
  if (!includeZero) return extent

  const [lowest, highest] = extent ?? [0, 0]

  return [Math.min(lowest, 0), Math.max(highest, 0)]
}

/**
 * The ticks an axis takes by itself; null where nothing tells how far it runs.
 *
 * @internal
 */
export function ownTicks(axis: ValueAxis): LinearTicks | null {
  const { extent, count } = axis

  if (isFixed(axis)) return exactTicks(extent, count, axis)

  const values = fittedExtent(axis)

  return values !== null && tellsHowFar(axis)
    ? linearTicks(values, count, axis)
    : null
}

// Whether an axis with something to fit, given one of its ends or neither, has
// what tells how far it runs: values other than zero, or an end apart from
// zero. Without values, it fits zero alone, and runs between zero and that end,
// so a `max` has to be above zero, and a `min` below it.
function tellsHowFar({ extent, min = 0, max = 0 }: ValueAxis): boolean {
  if (extent === null) return min < max

  return min !== max || extent.some((end) => end !== 0)
}

/**
 * What an axis has where nothing tells how far it runs: a tick at zero where
 * its values are all zero, or none without values. Its domain reaches out
 * from the end it's given, or without one, runs from 0 to 1.
 *
 * @internal
 */
export function bareTicks(axis: ValueAxis): LinearTicks {
  const end = axis.min ?? axis.max

  return {
    domain: end === undefined ? [0, 1] : domainOf([end, end], axis),
    ticks: axis.extent === null ? [] : [0],
  }
}
