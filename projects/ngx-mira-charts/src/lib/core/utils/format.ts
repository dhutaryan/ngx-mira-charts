import type { Tick } from './scale'

/**
 * The ticks of an axis of numbers, each labelled with its value: as `format`
 * writes it, or without one, as a number in the locale, with as many decimals
 * as the ticks have.
 *
 * @internal
 */
export function labelTicks(
  ticks: readonly Tick[],
  format: ((value: number) => string) | undefined,
  locale: string,
): Array<Tick & { readonly label: string }> {
  const write = format ?? tickValueFormat(ticks, locale)

  return ticks.map((tick) => ({ ...tick, label: write(tick.value) }))
}

/**
 * The label of a datum, from its value along an axis: the value as `format`
 * writes it, or without one, as it is. Empty where the datum has none. An
 * invalid date and NaN count as none, as on a number axis: a format of dates
 * would fail on them.
 *
 * @internal
 */
export function labelOf<Value>(
  value: Value | null | undefined,
  format: (value: Value) => string = String,
): string {
  const number = value instanceof Date ? value.getTime() : value

  if (value === null || value === undefined || Number.isNaN(number)) return ''

  // A format that looks a name up, `names[id]`, finds none for an id it doesn't
  // know, whatever its type says.
  return String(format(value) ?? '')
}

/**
 * Formats the values of an axis' ticks as numbers in the locale, with as
 * many decimals as the ticks have, 20 at most: 2,000, but 0.5, and 2.5 among
 * 0, 2.5 and 5. A value of -0 reads "0".
 *
 * @internal
 */
export function tickValueFormat(
  ticks: readonly Tick[],
  locale: string,
): (value: number) => string {
  const digits = ticks.reduce(
    (most, { value }) => Math.max(most, decimalsOf(value)),
    0,
  )
  const format = new Intl.NumberFormat(locale, {
    maximumFractionDigits: digits,
  })

  return (value) => format.format(value + 0)
}

/**
 * Formats a value as a number in the locale, with three decimals at most, or
 * below 1, three digits of its own: 0.0004 rather than 0. A value of -0 reads
 * "0".
 *
 * @internal
 */
export function numberFormat(locale: string): (value: number) => string {
  const decimals = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 })
  const digits = new Intl.NumberFormat(locale, { maximumSignificantDigits: 3 })

  return (value) => (Math.abs(value) < 1 ? digits : decimals).format(value + 0)
}

// The decimals a value has, 20 at most: 2 for 2.25, and none for 2,000.
// They're counted on the value to 15 digits, short of the noise of floating
// point: 0.30000000000000004, as 3 * 0.1 gives, has one.
function decimalsOf(value: number): number {
  const rounded = Number(value.toPrecision(15))

  return (
    Array.from({ length: 21 }, (_, digits) => digits).find(
      (digits) => Number(rounded.toFixed(digits)) === rounded,
    ) ?? 20
  )
}
