import type { ChartDatum } from '../types'

/** @internal */
export function valueAt(datum: ChartDatum, key: string): unknown {
  return (datum as Record<string, unknown>)[key]
}

/**
 * The value under `key` as a number to plot, or null when there's nothing to
 * plot there: no value, null, NaN, an infinity, or something other than a
 * number.
 *
 * @internal
 */
export function numberAt(datum: ChartDatum, key: string): number | null {
  const value = valueAt(datum, key)

  return typeof value === 'number' && Number.isFinite(value) ? value : null
}
