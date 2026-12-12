import type { AxisScale, Tick } from './scale'

/**
 * The ticks of an axis' scale, each with its label: on categories, the
 * label of the datum at the tick, from `labels`, as it is; on numbers, the
 * tick's value as `format` writes it, or else in the locale, with as many
 * decimals as the ticks have.
 *
 * @internal
 */
export function labelTicks(
  { type, ticks }: AxisScale,
  labels: readonly string[],
  format: ((value: number) => string) | undefined,
  locale: string,
): Array<Tick & { readonly label: string }> {
  if (type === 'category') {
    return ticks.map((tick) => ({ ...tick, label: labels[tick.value] }))
  }

  const write = format ?? tickValueFormat(ticks, locale)

  return ticks.map((tick) => ({ ...tick, label: write(tick.value) }))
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
export function valueFormat(locale: string): (value: number) => string {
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
