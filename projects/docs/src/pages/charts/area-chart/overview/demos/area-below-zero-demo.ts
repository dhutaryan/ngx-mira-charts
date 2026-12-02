import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraArea,
  MiraAreaChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-area-below-zero-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraAreaChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraArea,
  ],
  template: `
    <mira-area-chart [data]="day" ariaLabel="Power traded with the grid, kW">
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-area dataKey="grid" stroke="#db2777" />
    </mira-area-chart>
  `,
})
export class AreaBelowZeroDemo {
  // What the home uses less what the panels make: above zero it draws power
  // from the grid, below zero it sends the surplus there.
  protected readonly day = [
    { hour: '00:00', grid: 0.4 },
    { hour: '02:00', grid: 0.3 },
    { hour: '04:00', grid: 0.3 },
    { hour: '06:00', grid: 0.6 },
    { hour: '08:00', grid: -0.2 },
    { hour: '10:00', grid: -2.4 },
    { hour: '12:00', grid: -3 },
    { hour: '14:00', grid: -2.7 },
    { hour: '16:00', grid: -0.9 },
    { hour: '18:00', grid: 1.7 },
    { hour: '20:00', grid: 2 },
    { hour: '22:00', grid: 0.9 },
  ]
}
