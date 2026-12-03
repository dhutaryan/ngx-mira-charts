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
  selector: 'app-bar-stacked-demo',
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
      [data]="year"
      ariaLabel="A home's usage, from its solar panels and from the grid, kWh"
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
      <mira-tooltip />
    </mira-bar-chart>
  `,
})
export class BarStackedDemo {
  // A year at a home with solar panels: what it used, in kWh, month by
  // month, split into what came from its panels and from the grid.
  protected readonly year = [
    { month: 'Jan', fromSolar: 100, fromGrid: 280 },
    { month: 'Feb', fromSolar: 150, fromGrid: 190 },
    { month: 'Mar', fromSolar: 190, fromGrid: 130 },
    { month: 'Apr', fromSolar: 170, fromGrid: 110 },
    { month: 'May', fromSolar: 160, fromGrid: 90 },
    { month: 'Jun', fromSolar: 150, fromGrid: 80 },
    { month: 'Jul', fromSolar: 155, fromGrid: 85 },
    { month: 'Aug', fromSolar: 150, fromGrid: 90 },
    { month: 'Sep', fromSolar: 160, fromGrid: 100 },
    { month: 'Oct', fromSolar: 150, fromGrid: 150 },
    { month: 'Nov', fromSolar: 110, fromGrid: 230 },
    { month: 'Dec', fromSolar: 80, fromGrid: 310 },
  ]
}
