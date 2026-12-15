import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-axes-without-zero-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLineChart, MiraCartesianGrid, MiraXAxis, MiraYAxis, MiraLine],
  template: `
    <figure>
      <figcaption>With zero, the default</figcaption>
      <mira-line-chart
        [data]="day"
        [height]="200"
        ariaLabel="A room's temperature, °C, on an axis from zero"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-line dataKey="temperature" stroke="#8b5cf6" />
      </mira-line-chart>
    </figure>

    <figure>
      <figcaption>[includeZero]="false"</figcaption>
      <mira-line-chart
        [data]="day"
        [height]="200"
        ariaLabel="A room's temperature, °C, on an axis without zero"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis [includeZero]="false" />
        <mira-line dataKey="temperature" stroke="#8b5cf6" />
      </mira-line-chart>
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
export class AxesWithoutZeroDemo {
  // A living room's temperature over a winter day, in °C, every two hours.
  protected readonly day = [
    { hour: '00:00', temperature: 20.1 },
    { hour: '02:00', temperature: 19.7 },
    { hour: '04:00', temperature: 19.4 },
    { hour: '06:00', temperature: 19.3 },
    { hour: '08:00', temperature: 20.4 },
    { hour: '10:00', temperature: 21.6 },
    { hour: '12:00', temperature: 22.6 },
    { hour: '14:00', temperature: 23.4 },
    { hour: '16:00', temperature: 23.1 },
    { hour: '18:00', temperature: 22.5 },
    { hour: '20:00', temperature: 21.6 },
    { hour: '22:00', temperature: 20.8 },
  ]
}
