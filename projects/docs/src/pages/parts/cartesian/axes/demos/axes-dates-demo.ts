import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraCursor,
  MiraLine,
  MiraLineChart,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// In UTC: the ticks below are in UTC too, so the labels fall on them in every
// time zone, on the server as in the browser.
const MONTH = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' })
const DAY = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

@Component({
  selector: 'app-axes-dates-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    MiraTooltip,
  ],
  template: `
    <mira-line-chart
      [data]="readings"
      [height]="240"
      ariaLabel="kWh used since January 1, by date"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis
        type="number"
        dataKey="time"
        [ticks]="months"
        [tickFormat]="month"
        [labelFormat]="day"
      />
      <mira-y-axis />
      <mira-line dataKey="kwh" name="kWh since Jan 1" stroke="#3b82f6" />
      <mira-tooltip />
    </mira-line-chart>
  `,
})
export class AxesDatesDemo {
  // The first of each month, from January to July, in ms.
  protected readonly months = Array.from({ length: 7 }, (_, month) =>
    Date.UTC(2026, month, 1),
  )

  // Each `format` comes bound to its formatter.
  protected readonly month = MONTH.format
  protected readonly day = DAY.format

  // The meter's readings, each at its time in ms: a Date would do too.
  protected readonly readings = [
    { time: Date.UTC(2026, 0, 1), kwh: 0 },
    { time: Date.UTC(2026, 0, 8), kwh: 93 },
    { time: Date.UTC(2026, 0, 15), kwh: 180 },
    { time: Date.UTC(2026, 0, 22), kwh: 276 },
    { time: Date.UTC(2026, 2, 12), kwh: 905 },
    { time: Date.UTC(2026, 2, 19), kwh: 996 },
    { time: Date.UTC(2026, 2, 26), kwh: 1090 },
    { time: Date.UTC(2026, 3, 2), kwh: 1178 },
    { time: Date.UTC(2026, 5, 26), kwh: 2290 },
    { time: Date.UTC(2026, 6, 3), kwh: 2380 },
    { time: Date.UTC(2026, 6, 10), kwh: 2468 },
  ]
}
