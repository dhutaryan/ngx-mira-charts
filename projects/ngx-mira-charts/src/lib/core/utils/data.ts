import type { ChartDatum } from '../types'

/** @internal */
export function valueAt(datum: ChartDatum, key: string): unknown {
  return (datum as Record<string, unknown>)[key]
}

/**
 * The value under `key` as a number to plot, or null when there's nothing to
 * plot there: no value, null, NaN, an infinity, or something other than a
 * number. A -0, as `Math.round(-0.2)` gives, comes as 0, which reads "0".
 *
 * @internal
 */
export function numberAt(datum: ChartDatum, key: string): number | null {
  const value = valueAt(datum, key)

  return typeof value === 'number' && Number.isFinite(value) ? value + 0 : null
}

/**
 * The value under `key` as a number to place along a number axis: a number,
 * or a date's time in ms; null where there's nothing to place, as for an
 * invalid date, or for what `numberAt` gives null. A -0 comes as 0.
 *
 * @internal
 */
export function numberOrTimeAt(datum: ChartDatum, key: string): number | null {
  const value = valueAt(datum, key)
  const number = value instanceof Date ? value.getTime() : value

  return typeof number === 'number' && Number.isFinite(number)
    ? number + 0
    : null
}
