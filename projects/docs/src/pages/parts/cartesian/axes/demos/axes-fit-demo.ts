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
  selector: 'app-axes-fit-demo',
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
    <div class="box">
      <figure>
        <figcaption>A month by day</figcaption>
        <mira-line-chart
          [data]="may"
          [height]="200"
          ariaLabel="Solar output each day in May, kWh"
        >
          <mira-cartesian-grid strokeDasharray="3 3" />
          <mira-cursor />
          <mira-x-axis dataKey="day" />
          <mira-y-axis />
          <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
          <mira-tooltip />
        </mira-line-chart>
      </figure>

      <figure>
        <figcaption>A day by hour</figcaption>
        <mira-bar-chart
          [data]="day"
          [height]="200"
          ariaLabel="Solar output each hour of a sunny day, kW"
        >
          <mira-cartesian-grid strokeDasharray="3 3" [vertical]="false" />
          <mira-cursor />
          <mira-x-axis dataKey="hour" />
          <mira-y-axis />
          <mira-bar dataKey="solar" name="Solar" fill="#d97706" />
          <mira-tooltip />
        </mira-bar-chart>
      </figure>
    </div>
  `,
  styles: `
    /* A box to resize by its corner, which the charts fill. The rest is for
       the resizing: resize needs an overflow other than visible, and the
       sizes keep the box in reach. The charts need none of it. */
    .box {
      min-width: 200px;
      max-width: 100%;
      padding: 0 8px;
      resize: horizontal;
      overflow: hidden;
      border: 1px dashed #999;
    }

    figure {
      margin: 8px 0;
    }

    figcaption {
      margin-bottom: 4px;
      font-size: 12px;
    }
  `,
})
export class AxesFitDemo {
  // What a home's solar panels made each day in May, in kWh: sunny days, and
  // a few cloudy ones.
  protected readonly may = [
    22.4, 24.1, 18.3, 9.6, 12.2, 23.8, 25.1, 25.6, 21.9, 14.7, 8.2, 11.5, 19.8,
    24.3, 26, 26.4, 25.2, 20.1, 16.4, 22.7, 25.9, 26.8, 27.1, 23.5, 13.3, 10.9,
    18.6, 24.4, 26.2, 27, 25.7,
  ].map((solar, index) => ({ day: String(index + 1), solar }))

  // What they made on a sunny day, in kW, hour by hour.
  protected readonly day = [
    0, 0, 0, 0, 0, 0.1, 0.4, 1, 1.8, 2.6, 3.3, 3.8, 4.1, 4, 3.6, 3, 2.2, 1.4,
    0.6, 0.1, 0, 0, 0, 0,
  ].map((solar, hour) => ({
    hour: `${String(hour).padStart(2, '0')}:00`,
    solar,
  }))
}
