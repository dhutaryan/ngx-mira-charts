import { numberAttribute } from '@angular/core'

/**
 * Takes a number as an attribute, `width="640"`, as well as bound,
 * `[width]="640"`, and no value at all, or an empty one. A value that isn't a
 * finite number, like `width="auto"`, counts as none.
 *
 * @internal
 */
export function optionalNumber(value: unknown): number | undefined {
  const number = numberAttribute(value)

  return Number.isFinite(number) ? number : undefined
}

/**
 * A number, as an attribute too, or a date: not a date written as text, which
 * `optionalNumberOrTime` would take as none without a word.
 *
 * @internal
 */
export type NumberOrDate = number | `${number}` | Date | null | undefined

/**
 * Takes a number as `optionalNumber` does, or a date, as its time in ms. An
 * invalid date counts as none.
 *
 * @internal
 */
export function optionalNumberOrTime(value: NumberOrDate): number | undefined {
  return optionalNumber(value instanceof Date ? value.getTime() : value)
}
