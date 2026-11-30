import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-sizing-fixed-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLineChart, MiraCartesianGrid, MiraXAxis, MiraYAxis, MiraLine],
  template: `
    <mira-line-chart
      [data]="day"
      [width]="240"
      [height]="160"
      ariaLabel="Solar output, kW"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-line dataKey="solar" stroke="#d97706" />
    </mira-line-chart>
  `,
})
export class SizingFixedDemo {
  // What a home's solar panels made on a sunny day, in kW, every six hours.
  protected readonly day = [
    { hour: '00:00', solar: 0 },
    { hour: '06:00', solar: 0.3 },
    { hour: '12:00', solar: 4.1 },
    { hour: '18:00', solar: 0.6 },
  ]
}
