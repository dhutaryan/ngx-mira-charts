import { numberAttribute } from '@angular/core'

/**
 * Takes a size in px as an attribute, `width="640"`, as well as bound,
 * `[width]="640"`, and no value at all, or an empty one. A value that isn't a
 * number, like `width="auto"`, counts as none.
 *
 * @internal
 */
export function optionalNumber(value: unknown): number | undefined {
  const number = numberAttribute(value)

  return Number.isNaN(number) ? undefined : number
}
