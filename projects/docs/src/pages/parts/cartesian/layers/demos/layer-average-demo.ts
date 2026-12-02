import { DecimalPipe } from '@angular/common'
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
  MiraCartesianGrid,
  MiraChartLayer,
  MiraLayerContent,
  MiraLegend,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// A layer of your own: a dashed line across the plot at the average of the
// values under `dataKey`, with the average written over its left end, in the
// text's color. It goes while the series of its key is hidden, as by a
// legend.
@Component({
  selector: 'app-average-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => AverageLine) },
  ],
  template: `
    <ng-template miraLayerContent>
      @if (line(); as line) {
        <svg:line
          class="average-line"
          [attr.x1]="chart.plot().left"
          [attr.x2]="chart.plot().left + chart.plot().width"
          [attr.y1]="line.y"
          [attr.y2]="line.y"
          [attr.stroke]="stroke()"
        />
        <svg:text
          class="average-label"
          dx="4"
          dy="-4"
          [attr.x]="chart.plot().left"
          [attr.y]="line.y"
        >
          average {{ line.average | number: '1.1-1' }}
        </svg:text>
      }
    </ng-template>
  `,
  styles: `
    .average-line {
      stroke-dasharray: 6 4;
    }

    .average-label {
      fill: currentColor;
      font-size: 12px;
    }
  `,
})
export class AverageLine extends MiraChartLayer {
  /** The key of the values to average. */
  readonly dataKey = input.required<string>()
  /** The color of the line, the text's by default. */
  readonly stroke = input('currentColor')

  protected readonly chart = inject(MiraCartesianContext)

  // The average of the numbers under the key, and its y; null without any,
  // or while the series of the key is hidden.
  protected readonly line = computed(() => {
    const key = this.dataKey()
    const hidden = this.chart
      .series()
      .some((series) => series.dataKey() === key && series.hidden())

    if (hidden) return null

    const values = this.chart
      .data()
      .map((row) => (row as Record<string, unknown>)[key])
      .filter(
        (value): value is number =>
          typeof value === 'number' && Number.isFinite(value),
      )

    if (values.length === 0) return null

    const average =
      values.reduce((sum, value) => sum + value, 0) / values.length

    return { average, y: this.chart.yScale()(average) }
  })
}

@Component({
  selector: 'app-layer-average-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    MiraLegend,
    AverageLine,
  ],
  template: `
    <mira-line-chart
      [data]="day"
      [height]="240"
      ariaLabel="Home usage over a day, kW, with its average"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-line dataKey="usage" stroke="#3b82f6" />
      <app-average-line dataKey="usage" stroke="#3b82f6" />
      <mira-legend toggleable />
    </mira-line-chart>
  `,
})
export class LayerAverageDemo {
  // A sunny day at a home with solar panels: what the home uses, in kW,
  // every two hours.
  protected readonly day = [
    { hour: '00:00', usage: 0.4 },
    { hour: '02:00', usage: 0.3 },
    { hour: '04:00', usage: 0.3 },
    { hour: '06:00', usage: 0.9 },
    { hour: '08:00', usage: 1.4 },
    { hour: '10:00', usage: 0.8 },
    { hour: '12:00', usage: 1.1 },
    { hour: '14:00', usage: 0.9 },
    { hour: '16:00', usage: 1.2 },
    { hour: '18:00', usage: 2.3 },
    { hour: '20:00', usage: 2 },
    { hour: '22:00', usage: 0.9 },
  ]
}
