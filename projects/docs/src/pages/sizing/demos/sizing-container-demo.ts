import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-sizing-container-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLineChart, MiraCartesianGrid, MiraXAxis, MiraYAxis, MiraLine],
  template: `
    <div class="box">
      <mira-line-chart [data]="day" ariaLabel="Solar output and home usage, kW">
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-line dataKey="solar" stroke="#d97706" />
        <mira-line dataKey="usage" stroke="#3b82f6" />
      </mira-line-chart>
    </div>
  `,
  styles: `
    /* A box to resize by its corner, which the chart fills. The rest is for
       the resizing: resize needs an overflow other than visible, and the
       sizes keep the box in reach. The chart needs none of it. */
    .box {
      height: 240px;
      min-width: 200px;
      min-height: 120px;
      max-width: 100%;
      resize: both;
      overflow: hidden;
      border: 1px dashed #999;
    }
  `,
})
export class SizingContainerDemo {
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
