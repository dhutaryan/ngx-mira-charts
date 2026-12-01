import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraLegend,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-legend-position-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    MiraLegend,
  ],
  template: `
    <figure>
      <figcaption>position="right"</figcaption>
      <mira-bar-chart
        [data]="year"
        [height]="220"
        ariaLabel="Solar output and home usage over a year, kWh, legend on the right"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis dataKey="month" />
        <mira-y-axis />
        <mira-bar dataKey="solar" name="Solar" fill="#d97706" />
        <mira-bar dataKey="usage" name="Usage" fill="#3b82f6" />
        <mira-legend position="right" />
      </mira-bar-chart>
    </figure>

    <figure>
      <figcaption>position="top"</figcaption>
      <mira-bar-chart
        [data]="year"
        [height]="220"
        ariaLabel="Solar output and home usage over a year, kWh, legend on top"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis dataKey="month" />
        <mira-y-axis />
        <mira-bar dataKey="solar" name="Solar" fill="#d97706" />
        <mira-bar dataKey="usage" name="Usage" fill="#3b82f6" />
        <mira-legend position="top" />
      </mira-bar-chart>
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
export class LegendPositionDemo {
  // A year at a home with solar panels: what they made and what the home
  // used, in kWh, month by month.
  protected readonly year = [
    { month: 'Jan', solar: 120, usage: 380 },
    { month: 'Feb', solar: 200, usage: 340 },
    { month: 'Mar', solar: 380, usage: 320 },
    { month: 'Apr', solar: 520, usage: 280 },
    { month: 'May', solar: 640, usage: 250 },
    { month: 'Jun', solar: 660, usage: 230 },
    { month: 'Jul', solar: 680, usage: 240 },
    { month: 'Aug', solar: 580, usage: 240 },
    { month: 'Sep', solar: 420, usage: 260 },
    { month: 'Oct', solar: 260, usage: 300 },
    { month: 'Nov', solar: 130, usage: 340 },
    { month: 'Dec', solar: 90, usage: 390 },
  ]
}
