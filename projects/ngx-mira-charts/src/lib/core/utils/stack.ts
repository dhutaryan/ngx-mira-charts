import type { ChartDatum } from '../types'
import { numberAt } from './data'

/**
 * A series' value at a datum, and where it sits along y, in the values' own
 * units, for the y scale of the series' side to place, the chart's `yScale`
 * or `rightYScale`: from `start`, where it rests, to `end`. Alone, a value
 * rests on zero; in a stack, on the values before it.
 */
export type Span = {
  /**
   * The number under the series' key, as one to plot; null where a series in
   * a stack has none, and rests there with no height.
   */
  readonly value: number | null
  /**
   * Where the value rests: zero, or the end of the value before it in its
   * stack, on its side of zero.
   */
  readonly start: number
  /**
   * Where it ends: `start` plus the value, so below `start` for a value
   * below zero, and at `start` where there's no value. In a stack, `start`
   * and `end` are rounded to 12 significant digits, so read `value` for the
   * value itself.
   */
  readonly end: number
}

/**
 * A series to stack: the key of its values, and its stack, if it's in one.
 *
 * @internal
 */
export type StackMember = {
  readonly dataKey: string
  readonly stackId?: string
}

// What a stack gives is rounded to this many digits: past them, sums of
// decimals carry the noise of floating point. 0.2 + 0.4 is
// 0.6000000000000001, and the y axis would round that out to 0.7. The sums
// themselves run unrounded, so the rounding doesn't build up: rounded on the
// way, three thirds would come to 0.999999999999.
const DIGITS = 12

/**
 * Where the values of each series sit along y: a span per datum, for each
 * series in the order they come. What d3-shape's `stack` does, with the
 * values split by sign, as its `stackOffsetDiverging` splits them.
 *
 * - A series without a `stackId` rests on zero: it runs from zero to each
 *   value, and is null where it has none, so it breaks there.
 * - Series with the same `stackId` stack, in the order they come. A value
 *   above zero rests on the end of the last value above zero before it, and
 *   a value below zero on the end of the last one below zero, so the two
 *   sides never overlap.
 * - A zero, and a datum where a series in a stack has no value, rest on the
 *   side the series goes: above zero for a series with a value above it,
 *   below for one with values below zero only, and for a series of zeros, on
 *   its stack's side, above zero if any series of the stack goes there. A
 *   datum with no value has no height there, so the values after it rest
 *   where they would on a zero. A series in a stack with no value at all is
 *   null throughout, as it would be alone.
 * - The starts and ends in a stack are rounded to 12 significant digits,
 *   past which sums of decimals carry the noise of floating point.
 *
 * @internal
 */
export function stackSpans(
  data: readonly ChartDatum[],
  series: readonly StackMember[],
): Array<Array<Span | null>> {
  const valuesOf = series.map(({ dataKey }) =>
    data.map((datum) => numberAt(datum, dataKey)),
  )

  // The stacks with a value above zero: a series of zeros, with no side of
  // its own, rests on that side of its stack.
  const rising = new Set<string>()

  series.forEach(({ stackId }, rank) => {
    if (stackId !== undefined && valuesOf[rank].some(isAboveZero)) {
      rising.add(stackId)
    }
  })

  // How far each stack reaches at each datum so far, above zero and below.
  const stacks = new Map<string, { up: number[]; down: number[] }>()

  return series.map(({ stackId }, rank) => {
    const values = valuesOf[rank]

    if (stackId === undefined) {
      return values.map((value) =>
        value === null ? null : { value, start: 0, end: value },
      )
    }

    // With no value at all, it has nothing to show: rather than an area that
    // lies along the series before it, as a dataKey with a typo would give,
    // it breaks throughout, as it would alone.
    if (values.every((value) => value === null)) return values.map(() => null)

    const reached = stacks.get(stackId) ?? {
      up: new Array<number>(data.length).fill(0),
      down: new Array<number>(data.length).fill(0),
    }

    stacks.set(stackId, reached)

    // The side the series goes, where its zeros and missing values rest:
    // above zero if it has a value there, below if it has values only below,
    // and with zeros only, its stack's side.
    const rises =
      values.some(isAboveZero) ||
      (!values.some(isBelowZero) && rising.has(stackId))

    return values.map((value, index) => {
      const up = value === null || value === 0 ? rises : value > 0
      const side = up ? reached.up : reached.down
      const start = side[index]
      const end = start + (value ?? 0)

      side[index] = end

      return { value, start: round(start), end: round(end) }
    })
  })
}

function isAboveZero(value: number | null): boolean {
  return value !== null && value > 0
}

function isBelowZero(value: number | null): boolean {
  return value !== null && value < 0
}

function round(value: number): number {
  return Number(value.toPrecision(DIGITS))
}
