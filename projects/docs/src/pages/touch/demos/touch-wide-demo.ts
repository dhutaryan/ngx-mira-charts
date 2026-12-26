import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// June at a home with solar panels, by day, in kWh: what they made, and what
// the home used.
const SOLAR = [
  21, 24, 18, 9, 12, 22, 25, 26, 23, 14, 7, 11, 19, 24, 26, 25, 20, 13, 16, 23,
  27, 26, 22, 17, 8, 10, 18, 24, 25, 21,
]
const USAGE = [
  11, 10, 12, 14, 13, 16, 17, 10, 11, 12, 15, 14, 18, 17, 10, 11, 12, 13, 12,
  16, 15, 9, 10, 12, 15, 14, 17, 16, 11, 10,
]

@Component({
  selector: 'app-touch-wide-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    MiraTooltip,
  ],
  template: `
    <div class="scroller">
      <mira-bar-chart
        [data]="month"
        [width]="1200"
        [height]="240"
        ariaLabel="Solar output and home usage by day, kWh"
      >
        <mira-cartesian-grid strokeDasharray="3 3" [vertical]="false" />
        <mira-cursor />
        <mira-x-axis dataKey="day" />
        <mira-y-axis />
        <mira-bar dataKey="solar" name="Solar" fill="#d97706" />
        <mira-bar dataKey="usage" name="Usage" fill="#3b82f6" />
        <mira-tooltip />
      </mira-bar-chart>
    </div>
  `,
  styles: `
    .scroller {
      overflow-x: auto;
    }
  `,
})
export class TouchWideDemo {
  protected readonly month = SOLAR.map((solar, index) => ({
    day: `Jun ${index + 1}`,
    solar,
    usage: USAGE[index],
  }))
}
