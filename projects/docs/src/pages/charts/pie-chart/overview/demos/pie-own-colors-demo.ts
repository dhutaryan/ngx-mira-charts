import { ChangeDetectionStrategy, Component } from '@angular/core'
import { MiraLegend, MiraPie, MiraPieChart, MiraTooltip } from 'ngx-mira-charts'

@Component({
  selector: 'app-pie-own-colors-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraPieChart, MiraPie, MiraTooltip, MiraLegend],
  template: `
    <mira-pie-chart
      [data]="uses"
      nameKey="use"
      colorKey="color"
      ariaLabel="What the home's energy went to over a year, kWh"
    >
      <mira-pie dataKey="kwh" name="This year" />
      <mira-tooltip />
      <mira-legend />
    </mira-pie-chart>
  `,
})
export class PieOwnColorsDemo {
  // What the energy of a home with solar panels went to over a year, in kWh,
  // the car in a gray of its own.
  protected readonly uses = [
    { use: 'Heating', kwh: 3200 },
    { use: 'Hot water', kwh: 1400 },
    { use: 'Car', kwh: 2100, color: '#6b7280' },
    { use: 'Cooking', kwh: 600 },
    { use: 'Washing', kwh: 450 },
  ]
}
