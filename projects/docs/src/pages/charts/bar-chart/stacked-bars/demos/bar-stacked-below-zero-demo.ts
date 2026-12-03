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
  selector: 'app-bar-stacked-below-zero-demo',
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
      ariaLabel="A home's usage from its solar panels and from the grid, and what it sold to the grid, kWh"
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
      <mira-bar dataKey="sold" name="Sold" stackId="energy" fill="#db2777" />
      <mira-tooltip />
    </mira-bar-chart>
  `,
})
export class BarStackedBelowZeroDemo {
  // A year at a home with solar panels, in kWh: what it used from its panels
  // and from the grid, and what the panels made beyond that, sold to the
  // grid, below zero.
  protected readonly year = [
    { month: 'Jan', fromSolar: 100, fromGrid: 280, sold: -20 },
    { month: 'Feb', fromSolar: 150, fromGrid: 190, sold: -50 },
    { month: 'Mar', fromSolar: 190, fromGrid: 130, sold: -190 },
    { month: 'Apr', fromSolar: 170, fromGrid: 110, sold: -350 },
    { month: 'May', fromSolar: 160, fromGrid: 90, sold: -480 },
    { month: 'Jun', fromSolar: 150, fromGrid: 80, sold: -510 },
    { month: 'Jul', fromSolar: 155, fromGrid: 85, sold: -525 },
    { month: 'Aug', fromSolar: 150, fromGrid: 90, sold: -430 },
    { month: 'Sep', fromSolar: 160, fromGrid: 100, sold: -260 },
    { month: 'Oct', fromSolar: 150, fromGrid: 150, sold: -110 },
    { month: 'Nov', fromSolar: 110, fromGrid: 230, sold: -20 },
    { month: 'Dec', fromSolar: 80, fromGrid: 310, sold: -10 },
  ]
}
