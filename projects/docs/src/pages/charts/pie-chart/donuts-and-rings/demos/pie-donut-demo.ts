import { ChangeDetectionStrategy, Component } from '@angular/core'
import { MiraLegend, MiraPie, MiraPieChart, MiraTooltip } from 'ngx-mira-charts'

@Component({
  selector: 'app-pie-donut-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraPieChart, MiraPie, MiraTooltip, MiraLegend],
  template: `
    <mira-pie-chart
      [data]="uses"
      nameKey="use"
      ariaLabel="What the home's energy went to over a year, kWh"
    >
      <mira-pie dataKey="kwh" name="This year" innerRadius="60%" />
      <mira-tooltip />
      <mira-legend />
    </mira-pie-chart>
  `,
})
export class PieDonutDemo {
  // What the energy of a home with solar panels went to over a year, in kWh.
  protected readonly uses = [
    { use: 'Heating', kwh: 3200 },
    { use: 'Hot water', kwh: 1400 },
    { use: 'Car', kwh: 2100 },
    { use: 'Cooking', kwh: 600 },
    { use: 'Washing', kwh: 450 },
  ]
}
