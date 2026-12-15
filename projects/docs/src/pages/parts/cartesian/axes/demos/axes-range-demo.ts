import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraArea,
  MiraAreaChart,
  MiraCartesianGrid,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-axes-range-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraAreaChart, MiraCartesianGrid, MiraXAxis, MiraYAxis, MiraArea],
  template: `
    <figure>
      <figcaption>By the values, the default</figcaption>
      <mira-area-chart
        [data]="day"
        [height]="200"
        ariaLabel="A battery's charge, %, on an axis that fits it"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-area dataKey="charge" stroke="#0d9488" />
      </mira-area-chart>
    </figure>

    <figure>
      <figcaption>min="0" max="100"</figcaption>
      <mira-area-chart
        [data]="day"
        [height]="200"
        ariaLabel="A battery's charge, %, on an axis from 0 to 100"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis min="0" max="100" />
        <mira-area dataKey="charge" stroke="#0d9488" />
      </mira-area-chart>
    </figure>
  `,
  styles: `
    :host {
      display: block;
    }

    figure {
      margin: 0;
    }

    figure + figure {
      margin-top: 16px;
    }

    figcaption {
      margin-bottom: 4px;
      font-size: 12px;
    }
  `,
})
export class AxesRangeDemo {
  // How full a home's battery was on a cloudy day, in %, every two hours.
  protected readonly day = [
    { hour: '00:00', charge: 18 },
    { hour: '02:00', charge: 15 },
    { hour: '04:00', charge: 13 },
    { hour: '06:00', charge: 12 },
    { hour: '08:00', charge: 14 },
    { hour: '10:00', charge: 22 },
    { hour: '12:00', charge: 34 },
    { hour: '14:00', charge: 43 },
    { hour: '16:00', charge: 47 },
    { hour: '18:00', charge: 41 },
    { hour: '20:00', charge: 32 },
    { hour: '22:00', charge: 25 },
  ]
}
