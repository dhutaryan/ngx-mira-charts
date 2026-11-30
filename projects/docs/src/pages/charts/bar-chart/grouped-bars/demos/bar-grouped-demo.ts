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
  selector: 'app-bar-grouped-demo',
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
    <mira-bar-chart [data]="year" ariaLabel="Solar output and home usage, kWh">
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="month" />
      <mira-y-axis />
      <mira-bar dataKey="solar" fill="#d97706" />
      <mira-bar dataKey="usage" fill="#3b82f6" />
    </mira-bar-chart>
  `,
})
export class BarGroupedDemo {
  // A year at a home with solar panels: what they made and what the home
  // used, in kWh, month by month.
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
