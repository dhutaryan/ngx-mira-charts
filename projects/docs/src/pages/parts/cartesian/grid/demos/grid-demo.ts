import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-grid-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLineChart, MiraCartesianGrid, MiraXAxis, MiraYAxis, MiraLine],
  template: `
    <figure>
      <figcaption>the default</figcaption>
      <mira-line-chart
        [data]="day"
        [height]="180"
        ariaLabel="Solar output, kW, on a grid"
      >
        <mira-cartesian-grid />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-line dataKey="solar" stroke="#d97706" />
      </mira-line-chart>
    </figure>

    <figure>
      <figcaption>strokeDasharray="3 3"</figcaption>
      <mira-line-chart
        [data]="day"
        [height]="180"
        ariaLabel="Solar output, kW, on a dashed grid"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-line dataKey="solar" stroke="#d97706" />
      </mira-line-chart>
    </figure>

    <figure>
      <figcaption>[vertical]="false"</figcaption>
      <mira-line-chart
        [data]="day"
        [height]="180"
        ariaLabel="Solar output, kW, on lines across only"
      >
        <mira-cartesian-grid [vertical]="false" />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-line dataKey="solar" stroke="#d97706" />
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
export class GridDemo {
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
