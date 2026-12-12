import type { Point } from './path'
import type { SliceAngles } from './pie'

/**
 * A point a series draws: where it is; for an area or a bar, `base`, the y
 * it reaches to from there; and for a bar, `width`, from `x` on. A bar lying
 * across, in a horizontal chart, takes the same turned over: its `x` and
 * `width` run down the bands, and its `y` and `base` along the values.
 *
 * @internal
 */
export type MovingPoint = Point & {
  readonly base?: number
  readonly width?: number
}

/**
 * The points a series draws `t` of the way from `from` to `to`, as `t` runs
 * from 0 to 1: each datum's point goes, by its index, from its place in
 * `from` to its place in `to`, its `base` and its `width` along with it, and
 * keeps the rest of what it carries from `to`. A point with nowhere to come
 * from, past the end of `from` or where `from` has none, is at its place in
 * `to` all along; where `to` has none, there's none from the start. `t` can
 * run below 0 or past 1, as an easing that pulls back or overshoots gives:
 * each point then goes on along its way, back past its place in `from` or on
 * past its place in `to`.
 *
 * @internal
 */
export function pointsBetween<T extends MovingPoint | null>(
  from: ReadonlyArray<MovingPoint | null>,
  to: readonly T[],
  t: number,
): readonly T[] {
  return to.map((end, index) => {
    const start = from[index] ?? null

    if (end === null || start === null) return end

    return {
      ...end,
      x: between(start.x, end.x, t),
      y: between(start.y, end.y, t),
      ...(end.base === undefined
        ? {}
        : { base: between(start.base ?? end.base, end.base, t) }),
      ...(end.width === undefined
        ? {}
        : { width: between(start.width ?? end.width, end.width, t) }),
    }
  })
}

/**
 * Whether points going from `from` to `to` stay put, at their places in `to`
 * all the way: each datum's point that's in both is at the same x, y, `base`
 * and `width` in each. A point with nowhere to come from, or one that goes,
 * moves nowhere: points that come or go alone stay put, as do all of a
 * series' points as it's shown again or hidden.
 *
 * @internal
 */
export function pointsStayPut(
  from: ReadonlyArray<MovingPoint | null>,
  to: ReadonlyArray<MovingPoint | null>,
): boolean {
  return to.every((end, index) => {
    const start = from[index] ?? null

    return (
      end === null ||
      start === null ||
      (start.x === end.x &&
        start.y === end.y &&
        start.base === end.base &&
        start.width === end.width)
    )
  })
}

/**
 * The slices of a pie `t` of the way from `from` to `to`, as `t` runs from 0
 * to 1: each datum's slice goes, by its index, from its angles in `from` to
 * its angles in `to`, its start and its end each on its own way. A slice
 * with none in `from`, as a datum's whose name is shown again, opens out of
 * no width where it would have been there: at the end of the slice before
 * it in `from`, or at 12 o'clock before the first. A slice with none in
 * `to`, as a hidden name's, closes up the same way, where it would be in
 * `to`, to no width at 1. So the slices keep touching all the way, with no
 * gap or overlap between them: each one starts where the one before it
 * ends. A datum past the end of `to` has no slice, from the start.
 *
 * @internal
 */
export function anglesBetween(
  from: ReadonlyArray<SliceAngles | null>,
  to: ReadonlyArray<SliceAngles | null>,
  t: number,
): ReadonlyArray<SliceAngles | null> {
  return to.map((end, index) => {
    const start = from[index] ?? null

    if (start === null && end === null) return null

    const a = start ?? emptySliceAt(from, index)
    const b = end ?? emptySliceAt(to, index)

    return {
      start: between(a.start, b.start, t),
      end: between(a.end, b.end, t),
    }
  })
}

/**
 * Whether slices going from `from` to `to` stay put, at their angles in `to`
 * all the way: each datum of `to` has the same slice in both, or none in
 * either. Unlike a point, a slice that opens or closes moves, as do the
 * slices beside it; but slices that come where none were drawn stay put, as
 * the pie comes in as a whole.
 *
 * @internal
 */
export function anglesStayPut(
  from: ReadonlyArray<SliceAngles | null>,
  to: ReadonlyArray<SliceAngles | null>,
): boolean {
  if (from.every((start) => start === null)) return true

  return to.every((end, index) => {
    const start = from[index] ?? null

    return start === null || end === null
      ? start === end
      : start.start === end.start && start.end === end.end
  })
}

/**
 * The ms a CSS time stands for, `500ms` or `0.5s`, around spaces too; 0 for
 * a time below zero or something that isn't a time, such as `fast` or a
 * number without its unit, as an animation's duration takes them.
 *
 * @internal
 */
export function millisecondsOf(time: string): number {
  const text = time.trim().toLowerCase()
  const value = parseFloat(text)
  const ms = text.endsWith('ms')
    ? value
    : text.endsWith('s')
      ? value * 1000
      : NaN

  return ms > 0 ? ms : 0
}

// A slice of no width where the datum at `index` would have one, with none
// in `slices`: at the end of the last slice before it there, or at 12
// o'clock before the first.
function emptySliceAt(
  slices: ReadonlyArray<SliceAngles | null>,
  index: number,
): SliceAngles {
  const edge = slices
    .slice(0, index)
    .reduce((last, slice) => slice?.end ?? last, 0)

  return { start: edge, end: edge }
}

// `t` of the way from `a` to `b`: exactly `a` at 0, and exactly `b` at 1,
// where `a + (b - a) * t` can miss `b` by a little. Where `a` is `b`, `a`
// itself all along: the sum can miss it by a little in between, and a point
// that stays put would still change every frame.
function between(a: number, b: number, t: number): number {
  return a === b ? a : a * (1 - t) + b * t
}
