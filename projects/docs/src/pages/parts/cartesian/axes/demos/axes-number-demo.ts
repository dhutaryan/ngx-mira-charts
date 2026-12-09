import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-axes-number-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLineChart, MiraCartesianGrid, MiraXAxis, MiraYAxis, MiraLine],
  template: `
    <figure>
      <figcaption>As categories, a place per reading</figcaption>
      <mira-line-chart
        [data]="readings"
        [height]="200"
        ariaLabel="kWh used since day 0, a place per reading"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis dataKey="day" />
        <mira-y-axis />
        <mira-line dataKey="kwh" stroke="#3b82f6" />
      </mira-line-chart>
    </figure>

    <figure>
      <figcaption>type="number", each reading at its day</figcaption>
      <mira-line-chart
        [data]="readings"
        [height]="200"
        ariaLabel="kWh used since day 0, each reading at its day"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis type="number" dataKey="day" />
        <mira-y-axis />
        <mira-line dataKey="kwh" stroke="#3b82f6" />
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
export class AxesNumberDemo {
  // A home's meter, read once a week at a steady 13 kWh a day, but not for
  // seven weeks, nor for twelve: the day of each reading, and the kWh used
  // since day 0.
  protected readonly readings = [
    { day: 0, kwh: 0 },
    { day: 7, kwh: 93 },
    { day: 14, kwh: 180 },
    { day: 21, kwh: 276 },
    { day: 70, kwh: 905 },
    { day: 77, kwh: 996 },
    { day: 84, kwh: 1090 },
    { day: 91, kwh: 1178 },
    { day: 176, kwh: 2290 },
    { day: 183, kwh: 2380 },
    { day: 190, kwh: 2468 },
  ]
}
