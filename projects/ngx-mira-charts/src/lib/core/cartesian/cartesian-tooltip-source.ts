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
 * beside the pointer along y, on the plot. In a horizontal bar chart, the
 * other way round: beside the datum's band along y, and beside the pointer
 * along x.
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

      const format =
        series.valueFormat() ?? this.#chart.valueFormats()[series.yAxis()]
      const item: TooltipItem = {
        name: series.displayName(),
        dataKey: series.dataKey(),
        value,
        formattedValue: format(value),
        color: series.color(),
      }

      return [{ key: series, item }]
    })
    const { index, datum, label } = active

    return rows.length ? { index, datum, label, rows } : null
  })

  readonly anchor = computed<TooltipAnchor | null>(() => {
    const active = this.#chart.active()
    const pointer = this.#pointerAlongValues()

    if (active === null || pointer === null) return null

    // From the datum's place to the edges of its band, where it has one.
    const half = (this.#chart.bandwidth?.() ?? 0) / 2
    const start = active.position - half
    const end = active.position + half

    return this.#horizontal()
      ? { left: pointer, right: pointer, top: start, bottom: end }
      : { left: start, right: end, top: pointer, bottom: pointer }
  })

  readonly bounds = computed(() => this.#chart.plot())

  readonly #chart = inject(MiraCartesianContext)

  // Whether the chart is horizontal, laying its data out down y.
  readonly #horizontal = computed(
    () => this.#chart.yScale().type === 'category',
  )

  // Where the pointer is along the axis of the values: its height, or in a
  // horizontal chart, its x. A move along the data within the datum leaves
  // it as it is, and the box where it is.
  readonly #pointerAlongValues = computed(() => {
    const pointer = this.#chart.pointer()

    if (pointer === null) return null

    return this.#horizontal() ? pointer.x : pointer.y
  })
}
