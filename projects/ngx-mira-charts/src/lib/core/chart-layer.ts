import { Directive, TemplateRef, viewChild } from '@angular/core'

// Declared before the layer, whose query names it: the query is read as the
// layer's class is defined, in the built package as in the specs.
/**
 * Marks what a layer draws (`MiraChartLayer`): the `<ng-template>` in the
 * layer's own template that the chart renders into its svg. One per layer,
 * whatever comes before it; in an `@if`, it's drawn while the `@if` is on.
 * Import it in your layer's component: without it, the template goes
 * unnoticed, and the layer draws nothing.
 *
 * @example
 * ```html
 * <ng-template miraLayerContent>
 *   <svg:line class="target" [attr.y1]="y()" [attr.y2]="y()" … />
 * </ng-template>
 * ```
 */
@Directive({ selector: 'ng-template[miraLayerContent]' })
export class MiraLayerContent {}

/**
 * Something a chart draws in its svg: a line, an axis, the grid, or a layer
 * of your own. A layer is an element of its own in the chart's content: the
 * chart renders the layer's `<ng-template miraLayerContent>` into its svg, in
 * the order the layers are written, so the first one ends up at the bottom.
 * The rest of the layer's template, if it has any, shows where the layer is
 * written, in HTML over the svg.
 *
 * To draw a layer of your own, extend this class in a component that
 * provides itself under it,
 * `{ provide: MiraChartLayer, useExisting: forwardRef(() => Target) }`, and
 * put what it draws in an `<ng-template miraLayerContent>` in its template,
 * as `svg:` elements, importing `MiraLayerContent`. Inject
 * `MiraCartesianContext` for the plot area and the scales. The template runs
 * again when a signal it reads changes, or when your component is checked, as
 * on a new input: keep what it reads in signals, or call `markForCheck()`
 * when that changes.
 *
 * @example
 * ```ts
 * export class Target extends MiraChartLayer {
 *   readonly value = input.required<number>()
 *
 *   protected readonly y = computed(() => this.#chart.yScale()(this.value()))
 *
 *   readonly #chart = inject(MiraCartesianContext)
 * }
 * ```
 */
@Directive()
export abstract class MiraChartLayer {
  /**
   * What the layer draws: its `<ng-template miraLayerContent>`, while it's
   * there.
   */
  readonly template = viewChild(MiraLayerContent, { read: TemplateRef })
}
