// The whole circle, in radians.
const TAU = 2 * Math.PI

/**
 * Where a slice of a pie starts and ends: angles in radians, clockwise from
 * 12 o'clock.
 *
 * @internal
 */
export type SliceAngles = {
  readonly start: number
  readonly end: number
}

/**
 * The angles of a slice for each value, in the order of the values: from 12
 * o'clock clockwise, each value takes its share of their sum out of the
 * whole circle, the next one starting where it ends, and the last one ending
 * where the first starts. A value that isn't above zero, or null, has no
 * slice and takes no room; and values that add up past the largest number,
 * about 1.8e308, have none. d3-shape's `pie`, unsorted, gives the same
 * angles, but for a slice with no width where a value isn't above zero, and
 * a last slice that ends a hair off the whole circle.
 *
 * @internal
 */
export function sliceAngles(
  values: ReadonlyArray<number | null>,
): ReadonlyArray<SliceAngles | null> {
  const total = values.reduce<number>(
    (sum, value) => (value !== null && value > 0 ? sum + value : sum),
    0,
  )

  // A sum past the largest number leaves no shares to give: the last slice
  // would end at NaN.
  if (total === Infinity) return values.map(() => null)

  // The values before the slice, added in the same order as the total, so
  // the last slice ends at the whole circle exactly.
  let before = 0

  return values.map((value) => {
    if (value === null || value <= 0) return null

    const start = (before / total) * TAU

    before += value

    return { start, end: (before / total) * TAU }
  })
}

/**
 * A radius in px as it's given: px, as a number or as text such as `"40"`,
 * or a share of `room`, as text such as `"60%"`; null where it's none of
 * them, as `"auto"`, `""`, `NaN` or null.
 *
 * @internal
 */
export function radiusOf(
  value: number | string | null | undefined,
  room: number,
): number | null {
  if (value == null) return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null

  const text = value.trim()
  const share = text.endsWith('%')
  const number = share ? text.slice(0, -1) : text

  // `Number` takes '' as 0, as of `"%"`, and `parseFloat` takes '40px' as
  // 40: neither is a radius.
  if (number === '') return null

  const radius = Number(number)

  if (!Number.isFinite(radius)) return null

  return share ? (radius / 100) * room : radius
}
