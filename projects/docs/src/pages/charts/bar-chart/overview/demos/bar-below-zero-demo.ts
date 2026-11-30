import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-bar-below-zero-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
  ],
  template: `
    <mira-bar-chart [data]="year" ariaLabel="Balance with the grid, kWh">
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="month" />
      <mira-y-axis />
      <mira-bar dataKey="balance" fill="#db2777" />
    </mira-bar-chart>
  `,
})
export class BarBelowZeroDemo {
  // What the home used less what its panels made, in kWh, month by month:
  // above zero it drew more from the grid than it sent there.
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
