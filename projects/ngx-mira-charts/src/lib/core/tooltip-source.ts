import type { Signal } from '@angular/core'

import type { TooltipItem } from './tooltip'
import type { ChartDatum, PlotArea } from './types'

/**
 * The datum a tooltip shows: the one under the pointer, its label, and a row
 * for each of its values, each with a key that stays with it as the others
 * come and go.
 *
 * @internal
 */
export type TooltipDatum = {
  readonly index: number
  readonly datum: ChartDatum
  readonly label: string
  readonly rows: ReadonlyArray<{
    readonly key: object
    readonly item: TooltipItem
  }>
}

/**
 * What a tooltip's box goes beside, in px within the chart's svg: the box
 * keeps clear of `left` to `right` along x, and of `top` to `bottom` along y.
 * A point has the same two of each; the band of a datum, a width along x,
 * or a height down y in a horizontal bar chart.
 *
 * @internal
 */
export type TooltipAnchor = {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
  /**
   * The side the box goes on along each axis where it fits there, else it
   * goes on the other: right and below unless this says otherwise.
   */
  readonly preferredSide?: {
    readonly x: 'left' | 'right'
    readonly y: 'above' | 'below'
  }
}

/**
 * What a chart tells its tooltip: what to show, what the box goes beside,
 * and the rectangle the box stays on. Each kind of chart provides a source
 * of its own under it, so the tooltip shows what any chart has under the
 * pointer without knowing the kind.
 *
 * @internal
 */
export abstract class TooltipSource {
  /** What to show; null where there's nothing to. */
  abstract readonly content: Signal<TooltipDatum | null>
  /**
   * What the box goes beside. Never null while `content` isn't: the box
   * shows what it has wherever its anchor puts it.
   */
  abstract readonly anchor: Signal<TooltipAnchor | null>
  /** The rectangle the box stays on, where it fits. */
  abstract readonly bounds: Signal<PlotArea>
}
