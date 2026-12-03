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
  selector: 'app-area-stacked-demo',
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
      ariaLabel="A home's usage, from its solar panels and from the grid, kW"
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
      <mira-tooltip />
    </mira-area-chart>
  `,
})
export class AreaStackedDemo {
  // A sunny day at a home with solar panels: what it uses, in kW, every two
  // hours, split into what its panels cover and what comes from the grid.
  protected readonly day = [
    { hour: '00:00', fromSolar: 0, fromGrid: 0.4 },
    { hour: '02:00', fromSolar: 0, fromGrid: 0.3 },
    { hour: '04:00', fromSolar: 0, fromGrid: 0.3 },
    { hour: '06:00', fromSolar: 0.3, fromGrid: 0.6 },
    { hour: '08:00', fromSolar: 1.4, fromGrid: 0 },
    { hour: '10:00', fromSolar: 0.8, fromGrid: 0 },
    { hour: '12:00', fromSolar: 1.1, fromGrid: 0 },
    { hour: '14:00', fromSolar: 0.9, fromGrid: 0 },
    { hour: '16:00', fromSolar: 1.2, fromGrid: 0 },
    { hour: '18:00', fromSolar: 0.6, fromGrid: 1.7 },
    { hour: '20:00', fromSolar: 0, fromGrid: 2 },
    { hour: '22:00', fromSolar: 0, fromGrid: 0.9 },
  ]
}
