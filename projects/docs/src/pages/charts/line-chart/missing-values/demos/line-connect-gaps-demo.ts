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

// In UTC, as the ticks below are.
const HOUR = new Intl.DateTimeFormat('en', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

const DAY = Date.UTC(2026, 0, 15)
const at = (hours: number): number => DAY + hours * 3_600_000

@Component({
  selector: 'app-line-connect-gaps-demo',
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
      [data]="temperatures"
      ariaLabel="Temperature indoors and outdoors, °C, over a day"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis
        type="number"
        dataKey="time"
        [ticks]="hours"
        [tickFormat]="hour"
      />
      <mira-y-axis />
      <mira-line dataKey="indoor" stroke="#3b82f6" connectGaps />
      <mira-line dataKey="outdoor" stroke="#d97706" connectGaps />
      <mira-tooltip />
    </mira-line-chart>
  `,
})
export class LineConnectGapsDemo {
  // Every three hours, in ms.
  protected readonly hours = [0, 3, 6, 9, 12, 15, 18, 21].map(at)
  protected readonly hour = HOUR.format

  // A day in January, in °C: indoors from the thermostat every three hours,
  // outdoors from a weather service at moments of its own, in one list of
  // rows in the order of their times, each row with one of the two.
  protected readonly temperatures = [
    { time: at(0), indoor: 19 },
    { time: at(1.5), outdoor: 2.1 },
    { time: at(3), indoor: 18.6 },
    { time: at(5), outdoor: 1.4 },
    { time: at(6), indoor: 18.4 },
    { time: at(6.25), outdoor: 1.2 },
    { time: at(9), indoor: 19.6 },
    { time: at(12), indoor: 20.8 },
    { time: at(12.7), outdoor: 6.8 },
    { time: at(14), outdoor: 8.1 },
    { time: at(15), indoor: 21.2 },
    { time: at(18), indoor: 21 },
    { time: at(19.3), outdoor: 4.3 },
    { time: at(21), indoor: 20.2 },
    { time: at(23), outdoor: 2.6 },
  ]
}
