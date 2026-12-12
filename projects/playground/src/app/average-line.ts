import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
} from '@angular/core'
import {
  MiraCartesianContext,
  MiraChartLayer,
  MiraLayerContent,
} from 'ngx-mira-charts'

/**
 * A layer of the playground's own, to try layers from outside the library: a
 * dashed line across the plot at the average of the values under `dataKey`,
 * or down it in a horizontal bar chart, where the values go along x.
 */
@Component({
  selector: 'app-average-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => AverageLine) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g class="average-line">
        <svg:line
          [attr.x1]="line().x1"
          [attr.x2]="line().x2"
          [attr.y1]="line().y1"
          [attr.y2]="line().y2"
        />
        <svg:text
          [attr.x]="line().labelX"
          [attr.y]="line().labelY"
          [attr.text-anchor]="line().anchor"
        >
          {{ label() }}
        </svg:text>
      </svg:g>
    </ng-template>
  `,
  styles: `
    line {
      stroke: #d4a72c;
      stroke-dasharray: 6 4;
    }

    text {
      fill: #9a6700;
      font-size: 12px;
    }
  `,
})
export class AverageLine extends MiraChartLayer {
  readonly dataKey = input.required<string>()

  protected readonly chart = inject(MiraCartesianContext)
  protected readonly average = computed(() => {
    const key = this.dataKey()
    const values = this.chart
      .data()
      .map((row) => (row as Record<string, unknown>)[key])
      .filter((value): value is number => typeof value === 'number')

    return (
      values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length)
    )
  })

  // Where the line runs, and its label: across the plot at the average's y,
  // labelled above its right end; or in a horizontal bar chart, which tells
  // by its y scale laying out the data, down the plot at the average's x,
  // labelled right of its bottom, clear of the first bars, the longest
  // where the data are ranked.
  protected readonly line = computed(() => {
    const { left, top, width, height } = this.chart.plot()

    if (this.chart.yScale().type === 'category') {
      const x = this.chart.xScale()(this.average())

      return {
        x1: x,
        x2: x,
        y1: top,
        y2: top + height,
        labelX: x + 4,
        labelY: top + height - 4,
        anchor: 'start',
      }
    }

    const y = this.chart.yScale()(this.average())

    return {
      x1: left,
      x2: left + width,
      y1: y,
      y2: y,
      labelX: left + width,
      labelY: y - 4,
      anchor: 'end',
    }
  })

  protected readonly label = computed(
    () => `avg ${this.dataKey()}: ${Math.round(this.average())}`,
  )
}
