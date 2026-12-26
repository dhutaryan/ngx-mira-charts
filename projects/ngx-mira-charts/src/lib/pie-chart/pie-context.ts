import type { Signal } from '@angular/core'

import type { ChartDatum, ChartSize, PlotArea } from '../core/types'
import type { Point } from '../core/utils/path'
import type { MiraPie } from './pie'

/** The datum under the pointer in a pie chart, and where its slice is. */
export type ActiveSlice = {
  /** Its index in the data. */
  readonly index: number
  /** The row itself. */
  readonly datum: ChartDatum
  /** Its name, what its slices are told apart by. */
  readonly name: string
  /**
   * The middle angle of its slice under the pointer, in radians clockwise
   * from 12 o'clock.
   */
  readonly angle: number
  /**
   * The x of the middle of its slice under the pointer, in px within the
   * chart's svg: half-way out from the hole to the edge, at the slice's
   * middle angle.
   */
  readonly x: number
  /** The y of the middle of its slice under the pointer, as `x` goes. */
  readonly y: number
}

/**
 * What a pie chart tells the parts in it: its data and the names of its
 * slices, its size, where its pies go, their colors, and the pointer and the
 * datum under it. The pie chart provides itself under it, and its pies inject
 * it. Inject it in a part of your own: a layer that draws in the chart's svg
 * (`MiraChartLayer`), or a component that shows something in HTML over it.
 *
 * Each value is a signal: a template or a `computed` that reads it follows
 * the chart as its data and size change. Places are in px within the chart's
 * svg, worked out at the size it draws at. HTML in the chart's content is
 * laid over the svg from its top left corner, so it takes the same px, and
 * it lets the pointer through to the svg: give what takes clicks
 * `pointer-events: auto`.
 *
 * @example
 * ```ts
 * protected readonly top = computed(() => {
 *   const { x, y } = this.#chart.center()
 *
 *   return { x, y: y - this.#chart.radius() }
 * })
 *
 * readonly #chart = inject(MiraPieContext)
 * ```
 */
export abstract class MiraPieContext {
  /** The rows the chart plots, its `data`. */
  abstract readonly data: Signal<readonly ChartDatum[]>

  /**
   * The size the chart draws at, in px: its `width` and `height`, or its
   * container's. A side the container doesn't give it, as on the server, in
   * the first frame, while it's hidden or in a container without a height, is
   * 600 wide or 300 tall.
   */
  abstract readonly size: Signal<ChartSize>

  /** Every pie in the chart, in the order they're written. */
  abstract readonly pies: Signal<readonly MiraPie[]>

  /**
   * Where the pies go: the chart less its margin, and the room its legend
   * takes. Their `center` is its middle.
   */
  abstract readonly plot: Signal<PlotArea>

  /**
   * The middle of `plot`, in px within the chart's svg: where its pies are
   * centered.
   */
  abstract readonly center: Signal<Point>

  /**
   * The radius of the largest circle around `center` that fits in `plot`, in
   * px: how far a pie reaches unless it's given radii of its own, and what a
   * radius in % is a share of.
   */
  abstract readonly radius: Signal<number>

  /**
   * The name of each datum, in the order of the data: its value under the
   * chart's `nameKey`, as text, or, where it has none, and without a
   * `nameKey`, its index: "0", "1"…
   */
  abstract readonly names: Signal<readonly string[]>

  /**
   * The names whose slices the pies leave out, in every pie: the chart's
   * `hiddenNames`.
   */
  abstract readonly hiddenNames: Signal<readonly string[]>

  /**
   * The color the chart's palette gives each name without a color of its
   * own (`colorKey`), as a CSS value:
   * `var(--_mira-palette-color-1)` to `-8`, the palette's custom properties,
   * and past the eighth `var(--mira-palette-color-9, …)` and on, with the
   * first colors again where those aren't set.
   * The names take its colors in the order of the data, and each keeps its
   * color while it's in the data: a name that leaves it leaves its color to
   * the next one that comes, and one that comes back is a new one, which
   * takes the first color no name has.
   */
  abstract readonly palette: Signal<ReadonlyMap<string, string>>

  /**
   * The color of each datum's slices in every pie of the chart, in the order
   * of the data, as a CSS value: its name's, the name's own, under the
   * chart's `colorKey`, or the one the palette gives it. Data with the same
   * name have the same color. A color from the palette is a `var()` of the
   * palette's custom properties, which take their values in the chart: use
   * it in CSS there, not in a script.
   */
  abstract readonly colors: Signal<readonly string[]>

  /**
   * How far the slices are on their way to where the chart's latest values
   * put them, eased, from 0 to 1. A move starts as the slices of any pie
   * change, as the values change or a name is hidden or shown again, and as
   * a pie comes or goes. It's
   * 0 until the move's first frame, with the slices where they were drawn as
   * the values changed, and 1 once they're there, `--mira-animation-duration`
   * later. It's 1 between moves, and at once where the chart puts the slices
   * straight in place: on the first render, with the chart's `animated` off
   * and on the server. With `--mira-animation-duration` at 0s or under
   * reduced motion, it's 1 before the page is painted. Only the slices'
   * angles move: as the chart resizes or a pie's radii change, they take
   * their size at once. A layer of your own that moves along with the slices
   * draws what it shows `animationProgress()` of the way from where it drew
   * it as the values changed to where it goes now.
   */
  abstract readonly animationProgress: Signal<number>

  /**
   * Where the pointer last moved over the svg, in its px, over the margins
   * too; null before it comes and once it's left. Where a finger lifts, or a
   * pen, it stays, until a tap outside the chart, or until the chart resizes;
   * a scroll or a pinch that starts on the chart puts it back where it was.
   * It's placed again when the chart resizes under a pointer that stays put,
   * but not when the chart moves under it, as when the page scrolls: then it
   * waits for the pointer to move.
   */
  abstract readonly pointer: Signal<Point | null>

  /**
   * The index of the active datum: the one whose slice is under the pointer,
   * in whichever pie of the chart; null while there's none, as over the hole
   * of a donut, between rings or past a pie's edge. Where pies overlap, the
   * one drawn last, on top, has it. A slice is found where it is at rest:
   * the part it moves out under the pointer doesn't count, and the room it
   * leaves does; and, while the chart moves the slices to new angles, where
   * it's going. It follows the data and the size as they change under a
   * pointer that stays put.
   */
  abstract readonly activeIndex: Signal<number | null>

  /**
   * The active datum, the one at `activeIndex`: its index, its row, its name,
   * and the middle of its slice under the pointer, its angle and its point;
   * null while there's none.
   */
  abstract readonly active: Signal<ActiveSlice | null>
}
