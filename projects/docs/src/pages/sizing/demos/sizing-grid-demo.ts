import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-sizing-grid-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLineChart, MiraCartesianGrid, MiraXAxis, MiraYAxis, MiraLine],
  template: `
    <div class="box">
      <figure>
        <figcaption>Solar, kW</figcaption>
        <mira-line-chart
          [data]="day"
          [height]="160"
          ariaLabel="Solar output, kW"
        >
          <mira-cartesian-grid strokeDasharray="3 3" />
          <mira-x-axis dataKey="hour" />
          <mira-y-axis />
          <mira-line dataKey="solar" stroke="#d97706" />
        </mira-line-chart>
      </figure>

      <figure>
        <figcaption>Usage, kW</figcaption>
        <mira-line-chart [data]="day" [height]="160" ariaLabel="Home usage, kW">
          <mira-cartesian-grid strokeDasharray="3 3" />
          <mira-x-axis dataKey="hour" />
          <mira-y-axis />
          <mira-line dataKey="usage" stroke="#3b82f6" />
        </mira-line-chart>
      </figure>
    </div>
  `,
  styles: `
    /* Two columns that share a box to resize by its corner, and one above the
       other on a phone. The rest is for the resizing, as in the first demo on
       this page. The charts need nothing of their own. */
    .box {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      min-width: 200px;
      max-width: 100%;
      padding: 8px;
      resize: horizontal;
      overflow: hidden;
      border: 1px dashed #999;
    }

    @media (max-width: 600px) {
      .box {
        grid-template-columns: 1fr;
      }
    }

    figure {
      margin: 0;
    }

    figcaption {
      margin-bottom: 4px;
      font-size: 12px;
    }
  `,
})
export class SizingGridDemo {
  // A sunny day at a home with solar panels: what they make and what the
  // home uses, in kW, every six hours.
  protected readonly day = [
    { hour: '00:00', solar: 0, usage: 0.4 },
    { hour: '06:00', solar: 0.3, usage: 0.9 },
    { hour: '12:00', solar: 4.1, usage: 1.1 },
    { hour: '18:00', solar: 0.6, usage: 2.3 },
  ]
}
