import { ChangeDetectionStrategy, Component } from '@angular/core'
import { MiraLegend, MiraPie, MiraPieChart, MiraTooltip } from 'ngx-mira-charts'

@Component({
  selector: 'app-pie-rings-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraPieChart, MiraPie, MiraTooltip, MiraLegend],
  template: `
    <mira-pie-chart
      [data]="uses"
      nameKey="use"
      ariaLabel="What the home's energy went to, this year outside and the year before inside, kWh"
    >
      <mira-pie dataKey="lastYear" name="Last year" outerRadius="55%" />
      <mira-pie dataKey="kwh" name="This year" innerRadius="65%" />
      <mira-tooltip />
      <mira-legend />
    </mira-pie-chart>
  `,
})
export class PieRingsDemo {
  // What the energy of a home with solar panels went to over a year, in kWh,
  // and the year before, when the car was new.
  protected readonly uses = [
    { use: 'Heating', kwh: 3200, lastYear: 3900 },
    { use: 'Hot water', kwh: 1400, lastYear: 1500 },
    { use: 'Car', kwh: 2100, lastYear: 600 },
    { use: 'Cooking', kwh: 600, lastYear: 650 },
    { use: 'Washing', kwh: 450, lastYear: 500 },
  ]
}
