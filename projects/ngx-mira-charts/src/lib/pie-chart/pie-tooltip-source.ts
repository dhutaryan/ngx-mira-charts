import { Injectable, LOCALE_ID, computed, inject } from '@angular/core'

import type {
  TooltipAnchor,
  TooltipDatum,
  TooltipSource,
} from '../core/tooltip-source'
import { numberFormat } from '../core/utils/format'
import { onCircle } from '../core/utils/pie'
import { MOVED_OUT } from './pie'
import { MiraPieContext } from './pie-context'

/**
 * What a pie chart tells its tooltip: the name of the slice under the
 * pointer, and its value in each pie with a slice for it, in its datum's
 * color; the box goes beside the pie, on the slice's side, so it doesn't
 * cover the pie, on the room the chart's margin leaves.
 *
 * @internal
 */
@Injectable()
export class PieTooltipSource implements TooltipSource {
  // A row for each pie with a slice for the datum, in the order the pies are
  // written, keyed by the pie; the pie under the pointer has one. By the
  // datum's index alone: the same datum in another ring, or its slice moved,
  // shows the same.
  readonly content = computed<TooltipDatum | null>(() => {
    const index = this.#chart.activeIndex()

    if (index === null) return null

    const color = this.#chart.colors()[index]
    const rows = this.#chart.pies().flatMap((pie) => {
      const value = pie.sliceValue(index)

      if (value === null) return []

      const format = pie.valueFormat() ?? this.#numberFormat
      const item = {
        name: pie.displayName(),
        dataKey: pie.dataKey(),
        value,
        formattedValue: format(value),
        color,
      }

      return [{ key: pie, item }]
    })

    return {
      index,
      datum: this.#chart.data()[index],
      label: this.#chart.names()[index],
      rows,
    }
  })

  // The pies, across, as far as the farthest of them reaches, which the box
  // keeps clear of, its slices moved out under the pointer too; and, along y,
  // the point on that edge level with the slice's middle. The box goes on the slice's side where it fits: right of
  // the pie for a slice in its right half, 12 and 6 o'clock too, and above
  // that point for a slice in the upper half, not at 3 or 9 o'clock.
  readonly anchor = computed<TooltipAnchor | null>(() => {
    const active = this.#chart.active()

    if (active === null) return null

    const { angle } = active
    const center = this.#chart.center()
    const reach =
      Math.max(0, ...this.#chart.pies().map((pie) => pie.reach())) + MOVED_OUT
    const y = center.y + onCircle(reach, angle).y

    return {
      left: center.x - reach,
      right: center.x + reach,
      top: y,
      bottom: y,
      preferredSide: {
        x: angle > Math.PI ? 'left' : 'right',
        y: angle < Math.PI / 2 || angle > (3 * Math.PI) / 2 ? 'above' : 'below',
      },
    }
  })

  readonly bounds = computed(() => this.#chart.plot())

  readonly #chart = inject(MiraPieContext)

  // A value as text where its pie has no format of its own: a number in the
  // app's locale.
  readonly #numberFormat = numberFormat(inject(LOCALE_ID))
}
