import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraCursor,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-line-dots-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
  ],
  template: `
    <figure>
      <figcaption>dot and activeDot, the default</figcaption>
      <mira-line-chart
        [data]="day"
        [height]="180"
        ariaLabel="Solar output and home usage, kW, with dots"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-line dataKey="solar" stroke="#d97706" />
        <mira-line dataKey="usage" stroke="#3b82f6" />
      </mira-line-chart>
    </figure>

    <figure>
      <figcaption>[dot]="false"</figcaption>
      <mira-line-chart
        [data]="day"
        [height]="180"
        ariaLabel="Solar output and home usage, kW, without dots"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-line dataKey="solar" stroke="#d97706" [dot]="false" />
        <mira-line dataKey="usage" stroke="#3b82f6" [dot]="false" />
      </mira-line-chart>
    </figure>

    <figure>
      <figcaption>[activeDot]="false"</figcaption>
      <mira-line-chart
        [data]="day"
        [height]="180"
        ariaLabel="Solar output and home usage, kW, with no dot under the pointer"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-line dataKey="solar" stroke="#d97706" [activeDot]="false" />
        <mira-line dataKey="usage" stroke="#3b82f6" [activeDot]="false" />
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
export class LineDotsDemo {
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
