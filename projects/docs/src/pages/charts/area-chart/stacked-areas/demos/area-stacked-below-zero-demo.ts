import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraArea,
  MiraAreaChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-area-stacked-below-zero-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraAreaChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraArea,
    MiraTooltip,
  ],
  template: `
    <mira-area-chart
      [data]="day"
      ariaLabel="A home's usage from its solar panels and from the grid, and what it sold to the grid, kW"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-area
        dataKey="fromSolar"
        name="From solar"
        stackId="energy"
        stroke="#d97706"
      />
      <mira-area
        dataKey="fromGrid"
        name="From the grid"
        stackId="energy"
        stroke="#3b82f6"
      />
      <mira-area dataKey="sold" name="Sold" stackId="energy" stroke="#db2777" />
      <mira-tooltip />
    </mira-area-chart>
  `,
})
export class AreaStackedBelowZeroDemo {
  // A sunny day at a home with solar panels, in kW, every two hours: what it
  // uses from its panels and from the grid, and what the panels make beyond
  // that, sold to the grid, below zero.
  protected readonly day = [
    { hour: '00:00', fromSolar: 0, fromGrid: 0.4, sold: 0 },
    { hour: '02:00', fromSolar: 0, fromGrid: 0.3, sold: 0 },
    { hour: '04:00', fromSolar: 0, fromGrid: 0.3, sold: 0 },
    { hour: '06:00', fromSolar: 0.3, fromGrid: 0.6, sold: 0 },
    { hour: '08:00', fromSolar: 1.4, fromGrid: 0, sold: -0.2 },
    { hour: '10:00', fromSolar: 0.8, fromGrid: 0, sold: -2.4 },
    { hour: '12:00', fromSolar: 1.1, fromGrid: 0, sold: -3 },
    { hour: '14:00', fromSolar: 0.9, fromGrid: 0, sold: -2.7 },
    { hour: '16:00', fromSolar: 1.2, fromGrid: 0, sold: -0.9 },
    { hour: '18:00', fromSolar: 0.6, fromGrid: 1.7, sold: 0 },
    { hour: '20:00', fromSolar: 0, fromGrid: 2, sold: 0 },
    { hour: '22:00', fromSolar: 0, fromGrid: 0.9, sold: 0 },
  ]
}
