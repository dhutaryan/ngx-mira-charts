import { ChangeDetectionStrategy, Component } from '@angular/core'
import { MiraLine, MiraLineChart } from 'ngx-mira-charts'

@Component({
  selector: 'app-axes-none-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLineChart, MiraLine],
  template: `
    <mira-line-chart
      [data]="day"
      [width]="240"
      [height]="80"
      ariaLabel="Solar output over a day"
    >
      <mira-line
        dataKey="solar"
        stroke="#d97706"
        curve="monotone"
        [dot]="false"
        [activeDot]="false"
      />
    </mira-line-chart>
  `,
})
export class AxesNoneDemo {
  // What a home's solar panels made on a sunny day, in kW, every two hours.
  protected readonly day = [
    { hour: '00:00', solar: 0 },
    { hour: '02:00', solar: 0 },
    { hour: '04:00', solar: 0 },
    { hour: '06:00', solar: 0.3 },
    { hour: '08:00', solar: 1.6 },
    { hour: '10:00', solar: 3.2 },
    { hour: '12:00', solar: 4.1 },
    { hour: '14:00', solar: 3.6 },
    { hour: '16:00', solar: 2.1 },
    { hour: '18:00', solar: 0.6 },
    { hour: '20:00', solar: 0 },
    { hour: '22:00', solar: 0 },
  ]
}
