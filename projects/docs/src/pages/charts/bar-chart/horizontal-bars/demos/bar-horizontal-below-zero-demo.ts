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
  selector: 'app-bar-horizontal-below-zero-demo',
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
      [data]="year"
      [height]="360"
      ariaLabel="A home's balance with the grid, kWh"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis />
      <mira-y-axis dataKey="month" />
      <mira-bar dataKey="balance" fill="#db2777" />
      <mira-tooltip />
    </mira-bar-chart>
  `,
})
export class BarHorizontalBelowZeroDemo {
  // A year at a home with solar panels: what it drew from the grid less what
  // its panels sent to it, in kWh, month by month.
  protected readonly year = [
    { month: 'Jan', balance: 260 },
    { month: 'Feb', balance: 140 },
    { month: 'Mar', balance: -60 },
    { month: 'Apr', balance: -240 },
    { month: 'May', balance: -390 },
    { month: 'Jun', balance: -430 },
    { month: 'Jul', balance: -440 },
    { month: 'Aug', balance: -340 },
    { month: 'Sep', balance: -160 },
    { month: 'Oct', balance: 40 },
    { month: 'Nov', balance: 210 },
    { month: 'Dec', balance: 300 },
  ]
}
