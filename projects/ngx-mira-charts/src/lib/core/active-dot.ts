import { ChangeDetectionStrategy, Component, input } from '@angular/core'

import type { Point } from './utils/path'

/**
 * The bigger dot a line or an area puts on its value under the pointer: a
 * dot in the series' color, ringed in what's behind the chart, over a halo of
 * the same color at 25%. It lets the pointer through, to what's drawn under
 * it.
 *
 * @internal
 */
@Component({
  selector: 'g[miraActiveDot]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg:circle
      class="mira-active-dot-halo"
      r="10"
      [attr.cx]="point().x"
      [attr.cy]="point().y"
      [attr.fill]="color()"
    />
    <svg:circle
      class="mira-active-dot"
      r="6"
      [attr.cx]="point().x"
      [attr.cy]="point().y"
      [attr.fill]="color()"
    />
  `,
  styles: `
    .mira-active-dot-halo {
      fill-opacity: 0.25;
    }

    .mira-active-dot {
      stroke: var(--_mira-background);
      stroke-width: 2;
    }

    /* The pointer goes through, to whatever is drawn under the dot. On the
       circles themselves, not inherited from the host, so a page's rule for
       its own circles doesn't take it back. */
    .mira-active-dot-halo,
    .mira-active-dot {
      pointer-events: none;
    }
  `,
})
export class ActiveDot {
  /** Where the dot goes, in px within the chart's svg. */
  readonly point = input.required<Point>({ alias: 'miraActiveDot' })
  /** The series' color. */
  readonly color = input.required<string>()
}
