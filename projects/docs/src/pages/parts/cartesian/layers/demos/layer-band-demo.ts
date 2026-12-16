import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
} from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianContext,
  MiraCartesianGrid,
  MiraChartLayer,
  MiraLayerContent,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// A layer of your own: a faint band across the plot behind the datum with
// the label you name. It draws nothing in a chart without bands.
@Component({
  selector: 'app-band-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => BandMark) },
  ],
  template: `
    <ng-template miraLayerContent>
      @if (band(); as band) {
        <svg:rect
          class="band-mark"
          [attr.x]="band.x"
          [attr.y]="band.y"
          [attr.width]="band.width"
          [attr.height]="band.height"
        />
      }
    </ng-template>
  `,
  styles: `
    .band-mark {
      fill: currentColor;
      fill-opacity: 0.25;
    }
  `,
})
export class BandMark extends MiraChartLayer {
  /** The label of the datum to mark, as the tooltip's title has it. */
  readonly label = input.required<string>()

  // The datum's band, from the top of the plot to its bottom; null without
  // such a datum, or without bands.
  protected readonly band = computed(() => {
    const width = this.#chart.bandwidth?.()
    const index = this.#chart.labels().indexOf(this.label())

    if (width === undefined || index === -1) return null

    const { top, height } = this.#chart.plot()

    return {
      x: this.#chart.xScale()(index) - width / 2,
      y: top,
      width,
      height,
    }
  })

  readonly #chart = inject(MiraCartesianContext)
}

@Component({
  selector: 'app-layer-band-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    BandMark,
  ],
  template: `
    <mira-bar-chart
      [data]="year"
      [height]="240"
      ariaLabel="Solar output and home usage by month, kWh, with July marked"
    >
      <app-band-mark label="Jul" />
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-x-axis dataKey="month" />
      <mira-y-axis />
      <mira-bar dataKey="solar" fill="#d97706" />
      <mira-bar dataKey="usage" fill="#3b82f6" />
    </mira-bar-chart>
  `,
})
export class LayerBandDemo {
  // A year at a home with solar panels: what they make and what the home
  // uses, in kWh, by month.
  protected readonly year = [
    { month: 'Jan', solar: 120, usage: 380 },
    { month: 'Feb', solar: 200, usage: 340 },
    { month: 'Mar', solar: 380, usage: 320 },
    { month: 'Apr', solar: 520, usage: 280 },
    { month: 'May', solar: 640, usage: 250 },
    { month: 'Jun', solar: 660, usage: 230 },
    { month: 'Jul', solar: 680, usage: 240 },
    { month: 'Aug', solar: 580, usage: 240 },
    { month: 'Sep', solar: 420, usage: 260 },
    { month: 'Oct', solar: 260, usage: 300 },
    { month: 'Nov', solar: 130, usage: 340 },
    { month: 'Dec', solar: 90, usage: 390 },
  ]
}
