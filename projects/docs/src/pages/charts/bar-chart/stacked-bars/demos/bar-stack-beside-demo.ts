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
  selector: 'app-bar-stack-beside-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    MiraTooltip,
    MiraLegend,
  ],
  template: `
    <mira-bar-chart
      [data]="year"
      ariaLabel="A home's usage this year, from its solar panels and from the grid, beside last year's, kWh"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="month" />
      <mira-y-axis />
      <mira-bar
        dataKey="fromSolar"
        name="From solar"
        stackId="energy"
        fill="#d97706"
      />
      <mira-bar
        dataKey="fromGrid"
        name="From the grid"
        stackId="energy"
        fill="#3b82f6"
      />
      <mira-bar dataKey="lastYear" name="Last year" fill="#6b7280" />
      <mira-tooltip />
      <mira-legend toggleable />
    </mira-bar-chart>
  `,
})
export class BarStackBesideDemo {
  // A home with solar panels: what it used this year, in kWh, from its panels
  // and from the grid, and what it used last year, month by month.
  protected readonly year = [
    { month: 'Jan', fromSolar: 100, fromGrid: 280, lastYear: 410 },
    { month: 'Feb', fromSolar: 150, fromGrid: 190, lastYear: 360 },
    { month: 'Mar', fromSolar: 190, fromGrid: 130, lastYear: 330 },
    { month: 'Apr', fromSolar: 170, fromGrid: 110, lastYear: 300 },
    { month: 'May', fromSolar: 160, fromGrid: 90, lastYear: 270 },
    { month: 'Jun', fromSolar: 150, fromGrid: 80, lastYear: 250 },
    { month: 'Jul', fromSolar: 155, fromGrid: 85, lastYear: 255 },
    { month: 'Aug', fromSolar: 150, fromGrid: 90, lastYear: 250 },
    { month: 'Sep', fromSolar: 160, fromGrid: 100, lastYear: 280 },
    { month: 'Oct', fromSolar: 150, fromGrid: 150, lastYear: 320 },
    { month: 'Nov', fromSolar: 110, fromGrid: 230, lastYear: 360 },
    { month: 'Dec', fromSolar: 80, fromGrid: 310, lastYear: 420 },
  ]
}
