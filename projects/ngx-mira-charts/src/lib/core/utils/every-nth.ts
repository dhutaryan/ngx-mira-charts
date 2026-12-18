/**
 * Every `step`th item, from the first: all of them with a step of 1.
 *
 * @internal
 */
export function everyNth<T>(items: readonly T[], step: number): T[] {
  return items.filter((_, index) => index % step === 0)
}
