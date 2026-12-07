import {
  type Signal,
  afterRenderEffect,
  assertInInjectionContext,
  computed,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core'

/**
 * What a part of a chart draws, as the chart moves it: `target`, a value
 * for each datum where the chart's values put it, reached from what the part
 * drew as the target changed, `progress()` of the way there, the chart's
 * `animationProgress`, with `between` working out each frame. It must run in
 * the part's injection context, as in a field initializer: after each render
 * it keeps what the part drew, where the next move starts. Before its first
 * render, and where `staysPut` tells a way that goes nowhere, the part draws
 * `target` itself, and frames of the chart's move don't run it again.
 *
 * The chart starts a move as what its parts draw from changes, and `target`
 * has to change along with it: work it out from the same, with no `equal`
 * that keeps it as it was. Otherwise a part whose target stays would make its
 * last move again, from where it started.
 *
 * @internal
 */
export function injectMoving<T extends readonly unknown[]>(
  target: Signal<T>,
  progress: Signal<number>,
  between: (from: T, to: T, t: number) => T,
  staysPut: (from: T, to: T) => boolean,
): Signal<T> {
  assertInInjectionContext(injectMoving)

  // What the part drew last; none before its first render.
  const drawn = signal<T | null>(null)
  // Where the part goes, and where from: where it was drawn as the target
  // changed, unless it stays put on the way. Read untracked: drawing doesn't
  // change where it goes.
  const way = linkedSignal({
    source: target,
    computation: (to: T) => {
      const from = untracked(drawn)

      return { from: from === null || staysPut(from, to) ? to : from, to }
    },
  })
  const moving = computed(() => {
    const { from, to } = way()

    if (from === to) return to

    const t = progress()

    return t === 1 ? to : between(from, to, t)
  })

  afterRenderEffect(() => drawn.set(moving()))

  return moving
}
