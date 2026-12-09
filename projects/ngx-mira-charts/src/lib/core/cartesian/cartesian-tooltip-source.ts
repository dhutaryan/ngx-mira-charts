import { Injectable, computed, inject } from '@angular/core'

import type { TooltipItem } from '../tooltip'
import type {
  TooltipAnchor,
  TooltipDatum,
  TooltipSource,
} from '../tooltip-source'
import { numberAt } from '../utils/data'
import { MiraCartesianContext } from './cartesian-context'

/**
 * What a chart with an x and a y axis tells its tooltip: the datum under the
 * pointer and the value of each visible series there; the box goes beside
 * the datum along x, past the edge of its band in a chart with bands, and
 * beside the pointer along y, on the plot.
 *
 * @internal
 */
@Injectable()
export class CartesianTooltipSource implements TooltipSource {
  // Each visible series with a value at the datum, in the order the series
  // are written, keyed by the series; null where there's no datum or no
  // value to show.
  readonly content = computed<TooltipDatum | null>(() => {
    const active = this.#chart.active()

    if (active === null) return null

    const rows = this.#chart.visibleSeries().flatMap((series) => {
      const value = numberAt(active.datum, series.dataKey())

      if (value === null) return []

      const item: TooltipItem = {
        name: series.displayName(),
        dataKey: series.dataKey(),
        value,
        color: series.color(),
      }

      return [{ key: series, item }]
    })
    const { index, datum, label } = active

    return rows.length ? { index, datum, label, rows } : null
  })

  readonly anchor = computed<TooltipAnchor | null>(() => {
    const active = this.#chart.active()
    const y = this.#pointerY()

    if (active === null || y === null) return null

    // From the datum's x to the edge of its band, where it has one.
    const half = (this.#chart.bandwidth?.() ?? 0) / 2
    const { position } = active

    return { left: position - half, right: position + half, top: y, bottom: y }
  })

  readonly bounds = computed(() => this.#chart.plot())

  readonly #chart = inject(MiraCartesianContext)

  // The pointer's height: a move along x within the datum leaves it as it
  // is, and the box where it is.
  readonly #pointerY = computed(() => this.#chart.pointer()?.y ?? null)
}
