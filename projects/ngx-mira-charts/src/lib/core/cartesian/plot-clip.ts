import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core'

import { uniqueId } from '../utils/unique-id'
import { MiraCartesianContext } from './cartesian-context'

/**
 * A group of shapes that's cut at the edges of the plot while what's in it
 * runs past them, as a line does with values past an end its y axis is given.
 * While it doesn't, the group leaves its shapes as they are.
 *
 * @internal
 */
@Component({
  selector: 'g[miraPlotClip]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.clip-path]': 'runsPast() ? `url(#${id})` : null' },
  template: `
    @if (runsPast()) {
      <svg:clipPath [attr.id]="id">
        <svg:rect
          [attr.x]="plot().left - margin()"
          [attr.y]="plot().top - margin()"
          [attr.width]="plot().width + 2 * margin()"
          [attr.height]="plot().height + 2 * margin()"
        />
      </svg:clipPath>
    }
    <ng-content />
  `,
})
export class PlotClip {
  /** Whether what's in the group runs past the plot, and has to be cut. */
  readonly runsPast = input.required<boolean>({ alias: 'miraPlotClip' })

  /**
   * How far past the edges of the plot the group still shows, in px, none by
   * default: half its line's width, so that a line right along an edge keeps
   * all of it.
   */
  readonly margin = input(0)

  protected readonly id = uniqueId('plot-clip')
  protected readonly plot = inject(MiraCartesianContext).plot
}
