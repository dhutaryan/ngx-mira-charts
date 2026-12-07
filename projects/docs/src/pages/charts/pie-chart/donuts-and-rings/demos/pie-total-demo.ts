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
  MiraChartLayer,
  MiraLayerContent,
  MiraLegend,
  MiraPie,
  MiraPieChart,
  MiraPieContext,
} from 'ngx-mira-charts'

// A layer of your own: the sum of the values under `dataKey`, in the middle
// of the chart, in the text's color. It leaves out the names the chart
// hides, as by a click in its legend.
@Component({
  selector: 'app-pie-total',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => PieTotal) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:text
        class="pie-total"
        text-anchor="middle"
        dominant-baseline="central"
        [attr.x]="chart.center().x"
        [attr.y]="chart.center().y"
      >
        {{ total() | number }} kWh
      </svg:text>
    </ng-template>
  `,
  styles: `
    .pie-total {
      fill: currentColor;
      font-size: 16px;
      font-weight: 600;
    }
  `,
})
export class PieTotal extends MiraChartLayer {
  /** The key of the values to add up. */
  readonly dataKey = input.required<string>()

  protected readonly chart = inject(MiraPieContext)

  // The values under the key added up, as the pie takes them: numbers above
  // zero, but for the names hidden.
  protected readonly total = computed(() => {
    const key = this.dataKey()
    const names = this.chart.names()
    const hidden = new Set(this.chart.hiddenNames())

    return this.chart.data().reduce<number>((sum, datum, index) => {
      const value = (datum as Record<string, unknown>)[key]

      return typeof value === 'number' && value > 0 && !hidden.has(names[index])
        ? sum + value
        : sum
    }, 0)
  })
}

@Component({
  selector: 'app-pie-total-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraPieChart, MiraPie, MiraLegend, PieTotal],
  template: `
    <mira-pie-chart
      [data]="uses"
      nameKey="use"
      ariaLabel="What the home's energy went to over a year, kWh, and in all"
    >
      <mira-pie dataKey="kwh" name="This year" innerRadius="60%" />
      <app-pie-total dataKey="kwh" />
      <mira-legend toggleable />
    </mira-pie-chart>
  `,
})
export class PieTotalDemo {
  // What the energy of a home with solar panels went to over a year, in kWh.
  protected readonly uses = [
    { use: 'Heating', kwh: 3200 },
    { use: 'Hot water', kwh: 1400 },
    { use: 'Car', kwh: 2100 },
    { use: 'Cooking', kwh: 600 },
    { use: 'Washing', kwh: 450 },
  ]
}
