import { everyNth } from './every-nth'

/**
 * A label as an axis places it: its middle along the axis, in px, and how far
 * it reaches along the axis, its width along x, or its height down y.
 *
 * @internal
 */
export type PlacedLabel = {
  readonly offset: number
  readonly size: number
}

// The fewest ticks to ask an axis for: with one, an axis with values on both
// sides of zero can't be rounded out to a tick at either end.
const FEWEST_TICKS = 2

/**
 * Whether `labels`, in their order along the axis, each centered on its
 * place, leave at least `gap` px between each one and the next that shows. A
 * label of no size shows nothing, and takes no room: without an axis to label
 * the data, as many as there are fit.
 *
 * @internal
 */
export function labelsFit(
  labels: readonly PlacedLabel[],
  gap: number,
): boolean {
  const shown = labels.filter(({ size }) => size > 0)

  return shown.slice(1).every((label, index) => {
    const before = shown[index]

    return (
      Math.abs(label.offset - before.offset) >=
      (before.size + label.size) / 2 + gap
    )
  })
}

/**
 * The indexes of the labels an axis keeps, so that those that show fit as
 * `labelsFit` tells: every one where they all do, labels of no size too.
 * Otherwise every second, third… of those that show, from the first that
 * shows, the smallest step that fits, at most their number, which keeps the
 * first alone: a label of no size is left out then, as an app's format that
 * writes some labels empty has already left them out.
 *
 * @internal
 */
export function keptIndexes(
  labels: readonly PlacedLabel[],
  gap: number,
): number[] {
  const all = labels.map((_, index) => index)

  if (labelsFit(labels, gap)) return all

  const shown = all.filter((index) => labels[index].size > 0)
  const fits = (step: number): boolean =>
    labelsFit(
      everyNth(shown, step).map((index) => labels[index]),
      gap,
    )
  // All of them don't fit: from every second of them, up to the first alone.
  const steps = Array.from(
    { length: shown.length - 1 },
    (_, index) => index + 2,
  )

  return everyNth(shown, steps.find(fits) ?? shown.length)
}

/**
 * How many ticks to ask an axis for, from `count` down, one at a time, so
 * that their labels fit, as `fits` tells of a count: the most that do, and 2
 * where none does. A count of 2 or fewer stays as it is, and so does one that
 * isn't a finite number.
 *
 * @internal
 */
export function fittingCount(
  count: number,
  fits: (count: number) => boolean,
): number {
  if (!Number.isFinite(count) || count <= FEWEST_TICKS) return count

  const counts = Array.from(
    { length: Math.ceil(count - FEWEST_TICKS) },
    (_, index) => count - index,
  )

  return counts.find(fits) ?? FEWEST_TICKS
}
