import type { Signal } from '@angular/core'

import type { LegendItem, LegendPosition } from './legend'
import type { ChartSize } from './types'

/**
 * An item of a legend, with what it stands for in its chart: a key that
 * stays with it as the others come and go, and what hides it or shows it
 * again.
 *
 * @internal
 */
export type LegendEntry = {
  readonly key: object | string
  readonly item: LegendItem
  readonly toggle: () => void
}

/**
 * What a chart tells its legend: what to list, and its size, which can wrap
 * the legend onto more rows or fewer. Every chart is one, whatever its kind,
 * and provides itself under it: a legend in a chart injects it, and one out
 * of it gets the chart through its `for`, where nothing the chart provides
 * reaches.
 *
 * @internal
 */
export abstract class LegendSource {
  /** The chart's size. */
  abstract readonly size: Signal<ChartSize>
  /** What the legend lists, in order, hidden items too. */
  abstract readonly legendEntries: Signal<readonly LegendEntry[]>
}

/**
 * The legend as the chart sees it: the edge it sits along, and the room it
 * takes there. The legend provides itself under it, so the chart finds it
 * without importing it, and an app without a legend doesn't ship one.
 *
 * @internal
 */
export abstract class ChartLegend {
  /** The edge of the chart the legend sits along. */
  abstract readonly position: Signal<LegendPosition>
  /** The room it takes from the chart along that edge, in px. */
  abstract readonly room: Signal<number>
}
