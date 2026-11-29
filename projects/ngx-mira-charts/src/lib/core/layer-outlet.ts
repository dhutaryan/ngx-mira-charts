import { NgTemplateOutlet } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  type TemplateRef,
  input,
} from '@angular/core'

/**
 * Draws a layer's template in a view of its own. Angular tracks the signals a
 * template reads in the component view it's drawn into: drawn straight into
 * the chart's, a signal that one layer reads runs them all again, and a new
 * active index re-runs the grid and the axes along with the cursor and the
 * series. Here a layer runs again only when a signal it reads changes, or
 * when the layer itself is checked.
 *
 * @internal
 */
@Component({
  selector: 'g[miraLayerOutlet]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  template: `
    <ng-container [ngTemplateOutlet]="template()" />
  `,
})
export class LayerOutlet {
  /** What to draw: a layer's template. */
  readonly template = input<TemplateRef<unknown>>(undefined, {
    alias: 'miraLayerOutlet',
  })
}
