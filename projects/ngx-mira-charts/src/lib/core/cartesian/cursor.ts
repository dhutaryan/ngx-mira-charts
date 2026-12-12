import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
} from '@angular/core'

import { MiraChartLayer, MiraLayerContent } from '../chart-layer'
import { MiraCartesianContext } from './cartesian-context'

// The line the cursor draws through the datum under the pointer, from edge
// to edge of the plot, and how thick it is: as thick as the datum's band,
// which it covers, in a chart with bands, or else a hairline.
type CursorLine = {
  readonly x1: number
  readonly y1: number
  readonly x2: number
  readonly y2: number
  readonly thickness: number | null
}

/**
 * Marks the datum under the pointer across the plot: a vertical line at its
 * x, or its whole band in a chart with bands, such as the bar chart, lying
 * across the plot in a horizontal bar chart. Write it after the grid and
 * before the series, so it's drawn between them.
 *
 * @example
 * ```html
 * <mira-line-chart [data]="day">
 *   <mira-cartesian-grid />
 *   <mira-cursor />
 *   <mira-line dataKey="solar" />
 * </mira-line-chart>
 * ```
 */
@Component({
  selector: 'mira-cursor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => MiraCursor) },
  ],
  template: `
    <ng-template miraLayerContent>
      @if (line(); as line) {
        <svg:line
          [class.mira-cursor]="line.thickness === null"
          [class.mira-cursor-band]="line.thickness !== null"
          [attr.x1]="line.x1"
          [attr.x2]="line.x2"
          [attr.y1]="line.y1"
          [attr.y2]="line.y2"
          [attr.stroke-width]="line.thickness"
        />
      }
    </ng-template>
  `,
  styles: `
    /* The pointer goes through, to whatever is drawn under the cursor. Its
       ends are square with the plot's edges, whatever caps the page gives
       lines: a band's would reach past them by half its width. A line and a
       band each have a class of their own, so a rule for one leaves the
       other as it is. */
    .mira-cursor,
    .mira-cursor-band {
      pointer-events: none;
      stroke: var(--_mira-cursor-color);
      stroke-linecap: butt;
    }

    /* A band, the line as thick as the band, in its color, faint: the grid
       shows through, and it doesn't vie with the bars. */
    .mira-cursor-band {
      stroke-opacity: 0.25;
    }
  `,
})
export class MiraCursor extends MiraChartLayer {
  // What to draw while the pointer is on the plot: a line through the datum,
  // down the plot, or in a horizontal chart, where the data go down y,
  // across it.
  protected readonly line = computed<CursorLine | null>(() => {
    const active = this.#chart.active()

    if (active === null) return null

    const { position } = active
    const { left, top, width, height } = this.#chart.plot()
    const thickness = this.#chart.bandwidth?.() ?? null

    return this.#chart.yScale().type === 'category'
      ? { x1: left, x2: left + width, y1: position, y2: position, thickness }
      : { x1: position, x2: position, y1: top, y2: top + height, thickness }
  })

  readonly #chart = inject(MiraCartesianContext)
}
