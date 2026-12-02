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
  selector: 'app-area-gradient-demo',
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
    <figure>
      <figcaption>gradient</figcaption>
      <mira-area-chart
        [data]="day"
        ariaLabel="Solar output and home usage, kW, fading toward zero"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-area dataKey="solar" stroke="#d97706" gradient />
        <mira-area dataKey="usage" stroke="#3b82f6" gradient />
      </mira-area-chart>
    </figure>

    <figure>
      <figcaption>gradient, on both sides of zero</figcaption>
      <mira-area-chart
        [data]="day"
        ariaLabel="Power traded with the grid, kW, fading toward zero"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-area dataKey="grid" stroke="#db2777" gradient />
      </mira-area-chart>
    </figure>
  `,
})
export class AreaGradientDemo {
  // A sunny day at a home with solar panels, in kW, every two hours: what
  // they make, what the home uses, and the difference it trades with the
  // grid, above zero drawn from it, below zero sent to it.
  protected readonly day = [
    { hour: '00:00', solar: 0, usage: 0.4, grid: 0.4 },
    { hour: '02:00', solar: 0, usage: 0.3, grid: 0.3 },
    { hour: '04:00', solar: 0, usage: 0.3, grid: 0.3 },
    { hour: '06:00', solar: 0.3, usage: 0.9, grid: 0.6 },
    { hour: '08:00', solar: 1.6, usage: 1.4, grid: -0.2 },
    { hour: '10:00', solar: 3.2, usage: 0.8, grid: -2.4 },
    { hour: '12:00', solar: 4.1, usage: 1.1, grid: -3 },
    { hour: '14:00', solar: 3.6, usage: 0.9, grid: -2.7 },
    { hour: '16:00', solar: 2.1, usage: 1.2, grid: -0.9 },
    { hour: '18:00', solar: 0.6, usage: 2.3, grid: 1.7 },
    { hour: '20:00', solar: 0, usage: 2, grid: 2 },
    { hour: '22:00', solar: 0, usage: 0.9, grid: 0.9 },
  ]
}
