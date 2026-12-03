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
  MiraLine,
  MiraLineChart,
  MiraTopLayerContent,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// A layer of your own in two places: a dashed line across the plot at
// `value`, drawn where the layer is written, and a label over its right end,
// in the chart's top layer. The label is in the text's color, ringed in the
// chart's background, and lets the pointer through.
@Component({
  selector: 'app-labeled-target',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent, MiraTopLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => LabeledTarget) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:line
        class="target-line"
        [attr.x1]="chart.plot().left"
        [attr.x2]="chart.plot().left + chart.plot().width"
        [attr.y1]="y()"
        [attr.y2]="y()"
      />
    </ng-template>
    <ng-template miraTopLayerContent>
      <svg:text
        class="target-label"
        dy="-6"
        text-anchor="end"
        [attr.x]="chart.plot().left + chart.plot().width"
        [attr.y]="y()"
      >
        target
      </svg:text>
    </ng-template>
  `,
  styles: `
    .target-line {
      stroke: currentColor;
      stroke-dasharray: 6 4;
    }

    .target-label {
      fill: currentColor;
      font-size: 12px;
      paint-order: stroke;
      stroke: var(--mira-background, Canvas);
      stroke-width: 4px;
      stroke-linejoin: round;
      pointer-events: none;
    }
  `,
})
export class LabeledTarget extends MiraChartLayer {
  /** The value the target is at. */
  readonly value = input.required<number>()

  protected readonly chart = inject(MiraCartesianContext)
  protected readonly y = computed(() => this.chart.yScale()(this.value()))
}

@Component({
  selector: 'app-layer-top-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    LabeledTarget,
  ],
  template: `
    <mira-line-chart
      [data]="day"
      [height]="240"
      ariaLabel="Home usage over a day, kW, against a target of 1 kW"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <app-labeled-target [value]="1" />
      <mira-line dataKey="usage" stroke="#3b82f6" />
    </mira-line-chart>
  `,
})
export class LayerTopDemo {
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
