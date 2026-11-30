import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraLine,
  MiraLineChart,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-tooltip-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraLineChart,
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    MiraBar,
    MiraTooltip,
  ],
  template: `
    <figure>
      <figcaption>in a line chart</figcaption>
      <mira-line-chart
        [data]="day"
        [height]="200"
        ariaLabel="Solar output and home usage, kW, in lines"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
        <mira-line dataKey="usage" name="Usage" stroke="#3b82f6" />
        <mira-tooltip />
      </mira-line-chart>
    </figure>

    <figure>
      <figcaption>in a bar chart</figcaption>
      <mira-bar-chart
        [data]="day"
        [height]="200"
        ariaLabel="Solar output and home usage, kW, in bars"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-bar dataKey="solar" name="Solar" fill="#d97706" />
        <mira-bar dataKey="usage" name="Usage" fill="#3b82f6" />
        <mira-tooltip />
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
export class TooltipDemo {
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
