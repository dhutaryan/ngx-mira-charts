import {
  type Signal,
  afterRenderEffect,
  assertInInjectionContext,
  computed,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core'

import { type MovingPoint, pointsBetween, staysPut } from '../utils/tween'
import { MiraCartesianContext } from './cartesian-context'

/**
 * The points a series draws, as the chart moves it: `target`'s, where the
 * chart's values put them, reached from where the series drew its points
 * as the target changed, the chart's `animationProgress()` of the way there.
 * It must run in the series' injection context, as in a field initializer:
 * it injects the chart, and after each render it keeps what the series drew,
 * where the next move starts. A point with nowhere to come from, as a datum's
 * that comes, is where it goes at once. A series whose points stay put, as
 * on its first render, while another series moves, or as it's hidden or
 * shown again, draws `target` itself, and frames of the chart's move don't
 * run it again.
 *
 * The chart starts a move as the spans, the x positions, the y scale or its
 * size change, and `target` has to change along with it: work it out from
 * them, with no `equal` that keeps it as it was. Otherwise a series whose
 * target stays would make its last move again, from where it started.
 *
 * @internal
 */
export function injectMovingPoints<T extends MovingPoint | null>(
  target: Signal<readonly T[]>,
): Signal<readonly T[]> {
  assertInInjectionContext(injectMovingPoints)

  const chart = inject(MiraCartesianContext)
  // What the series drew last; none before its first render.
  const drawn = signal<readonly T[] | null>(null)
  // Where the series goes, and where from: where it was drawn as the target
  // changed, unless its points stay put on the way. Read untracked: drawing
  // doesn't change where it goes.
  const way = linkedSignal({
    source: target,
    computation: (to: readonly T[]) => {
      const from = untracked(drawn)

      return { from: from === null || staysPut(from, to) ? to : from, to }
    },
  })
  const moving = computed(() => {
    const { from, to } = way()

    if (from === to) return to

    const progress = chart.animationProgress()

    return progress === 1 ? to : pointsBetween(from, to, progress)
  })

  afterRenderEffect(() => drawn.set(moving()))

  return moving
}
