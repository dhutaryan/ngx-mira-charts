import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraLegend,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-bar-horizontal-grouped-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    MiraLegend,
    MiraTooltip,
  ],
  template: `
    <mira-bar-chart
      horizontal
      [data]="halfYear"
      [height]="360"
      ariaLabel="Solar output and home usage, kWh, the first half of a year"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis />
      <mira-y-axis dataKey="month" />
      <mira-bar dataKey="solar" name="Solar" fill="#d97706" />
      <mira-bar dataKey="usage" name="Usage" fill="#3b82f6" />
      <mira-legend position="right" />
      <mira-tooltip />
    </mira-bar-chart>
  `,
})
export class BarHorizontalGroupedDemo {
  // The first half of a year at a home with solar panels: what they made and
  // what the home used, in kWh, month by month.
  protected readonly halfYear = [
    { month: 'Jan', solar: 120, usage: 380 },
    { month: 'Feb', solar: 200, usage: 340 },
    { month: 'Mar', solar: 380, usage: 320 },
    { month: 'Apr', solar: 520, usage: 280 },
    { month: 'May', solar: 640, usage: 250 },
    { month: 'Jun', solar: 660, usage: 230 },
  ]
}
