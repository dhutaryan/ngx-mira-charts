import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
} from '@angular/core'

import { MiraChartLayer, MiraLayerContent } from '../chart-layer'
import { MiraCartesianContext } from './cartesian-context'

// What the cursor draws. A type of its own, so the template can't take a
// field of one shape for the other.
type CursorShape =
  | {
      readonly kind: 'line'
      readonly x: number
      readonly top: number
      readonly bottom: number
    }
  | {
      readonly kind: 'band'
      readonly x: number
      readonly y: number
      readonly width: number
      readonly height: number
    }

/**
 * Marks the datum under the pointer across the plot: a vertical line at its
 * x, or its whole band in a chart with bands, such as the bar chart. Write it
 * after the grid and before the series, so it's drawn between them.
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
      @if (shape(); as shape) {
        @if (shape.kind === 'band') {
          <svg:rect
            class="mira-cursor-band"
            [attr.x]="shape.x"
            [attr.y]="shape.y"
            [attr.width]="shape.width"
            [attr.height]="shape.height"
          />
        } @else {
          <svg:line
            class="mira-cursor"
            [attr.x1]="shape.x"
            [attr.x2]="shape.x"
            [attr.y1]="shape.top"
            [attr.y2]="shape.bottom"
          />
        }
      }
    </ng-template>
  `,
  styles: `
    /* The pointer goes through, to whatever is drawn under the cursor. */
    .mira-cursor,
    .mira-cursor-band {
      pointer-events: none;
    }

    .mira-cursor {
      stroke: var(--_mira-cursor-color);
    }

    /* The line's color, faint: the grid shows through, and it doesn't vie
       with the bars. */
    .mira-cursor-band {
      fill: var(--_mira-cursor-color);
      fill-opacity: 0.25;
    }
  `,
})
export class MiraCursor extends MiraChartLayer {
  // What to draw while the pointer is on the plot: the datum's band where the
  // chart has bands, a line at its x where each datum is a point.
  protected readonly shape = computed<CursorShape | null>(() => {
    const active = this.#chart.active()

    if (active === null) return null

    const { position: x } = active
    const { top, height } = this.#chart.plot()
    const bandwidth = this.#chart.bandwidth?.()

    return bandwidth === undefined
      ? { kind: 'line', x, top, bottom: top + height }
      : { kind: 'band', x: x - bandwidth / 2, y: top, width: bandwidth, height }
  })

  readonly #chart = inject(MiraCartesianContext)
}
