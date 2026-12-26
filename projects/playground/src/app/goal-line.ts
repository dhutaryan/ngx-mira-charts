import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  model,
} from '@angular/core'
import {
  MiraCartesianContext,
  MiraChartLayer,
  MiraLayerContent,
} from 'ngx-mira-charts'

/**
 * A layer of the playground's own that takes a finger or a mouse: a goal
 * across the plot, dragged up and down by its handle. In its own handler, it
 * asks the chart where the pointer is (#72).
 */
@Component({
  selector: 'app-goal-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => GoalLine) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:line
        [attr.x1]="chart.plot().left"
        [attr.x2]="right()"
        [attr.y1]="y()"
        [attr.y2]="y()"
      />
      <svg:circle
        r="14"
        [attr.cx]="right() - 24"
        [attr.cy]="y()"
        (pointerdown)="grab($event)"
        (pointermove)="drag($event)"
      />
    </ng-template>
  `,
  styles: `
    line {
      stroke: #db2777;
      stroke-width: 2;
      stroke-dasharray: 6 4;
    }

    /* The finger on it is its own: the browser scrolls nothing with it. A block,
       as it passes over touch-action on a shape, which is inline. */
    circle {
      display: block;
      fill: #db2777;
      cursor: ns-resize;
      touch-action: none;
    }
  `,
})
export class GoalLine extends MiraChartLayer {
  readonly value = model.required<number>()

  protected readonly chart = inject(MiraCartesianContext)
  protected readonly y = computed(() => this.chart.yScale()(this.value()))
  protected readonly right = computed(() => {
    const { left, width } = this.chart.plot()

    return left + width
  })

  protected grab({ target, pointerId }: PointerEvent): void {
    const handle = target as Element

    // The mouse stays the handle's as it goes past it, as a finger does.
    handle.setPointerCapture(pointerId)
  }

  protected drag({ target, pointerId }: PointerEvent): void {
    const handle = target as Element
    const pointer = this.chart.pointer()

    if (!handle.hasPointerCapture(pointerId) || pointer === null) return

    const { top, height } = this.chart.plot()
    const y = Math.min(Math.max(pointer.y, top), top + height)

    this.value.set(this.chart.yScale().invert(y))
  }
}
