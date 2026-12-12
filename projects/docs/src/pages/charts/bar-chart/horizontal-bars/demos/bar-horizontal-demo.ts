import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-bar-horizontal-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    MiraTooltip,
  ],
  template: `
    <mira-bar-chart
      horizontal
      [data]="appliances"
      ariaLabel="What each appliance of a home used in a year, kWh"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis />
      <mira-y-axis dataKey="appliance" />
      <mira-bar dataKey="usage" fill="#3b82f6" />
      <mira-tooltip />
    </mira-bar-chart>
  `,
})
export class BarHorizontalDemo {
  // A year at a home: what each appliance used, in kWh, largest first.
  protected readonly appliances = [
    { appliance: 'Heat pump', usage: 3400 },
    { appliance: 'Electric car charger', usage: 2600 },
    { appliance: 'Water heater', usage: 1500 },
    { appliance: 'Fridge and freezer', usage: 650 },
    { appliance: 'Washing machine', usage: 520 },
    { appliance: 'Dishwasher', usage: 300 },
    { appliance: 'Lighting', usage: 280 },
  ]
}
