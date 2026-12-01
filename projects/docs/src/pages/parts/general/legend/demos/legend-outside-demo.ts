import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraLegend,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-legend-outside-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    MiraLegend,
  ],
  template: `
    <header>
      <span class="title">A sunny day, in kW</span>
      <div role="group" aria-label="Legend of the chart of a sunny day">
        <mira-legend [for]="chart" />
      </div>
    </header>

    <mira-line-chart
      #chart
      [data]="day"
      [height]="220"
      ariaLabel="Solar output and home usage, kW"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
      <mira-line dataKey="usage" name="Usage" stroke="#3b82f6" />
    </mira-line-chart>
  `,
  styles: `
    :host {
      display: block;
    }

    /* The title at the start, the legend at the end. */
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }

    .title {
      font-weight: 600;
    }
  `,
})
export class LegendOutsideDemo {
  // A sunny day at a home with solar panels: what they make and what the
  // home uses, in kW, every two hours.
  protected readonly day = [
    { hour: '00:00', solar: 0, usage: 0.4 },
    { hour: '02:00', solar: 0, usage: 0.3 },
    { hour: '04:00', solar: 0, usage: 0.3 },
    { hour: '06:00', solar: 0.3, usage: 0.9 },
    { hour: '08:00', solar: 1.6, usage: 1.4 },
    { hour: '10:00', solar: 3.2, usage: 0.8 },
    { hour: '12:00', solar: 4.1, usage: 1.1 },
    { hour: '14:00', solar: 3.6, usage: 0.9 },
    { hour: '16:00', solar: 2.1, usage: 1.2 },
    { hour: '18:00', solar: 0.6, usage: 2.3 },
    { hour: '20:00', solar: 0, usage: 2 },
    { hour: '22:00', solar: 0, usage: 0.9 },
  ]
}
