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

@Component({
  selector: 'app-axes-formats-demo',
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
    <mira-bar-chart
      [data]="year"
      [height]="240"
      ariaLabel="What a home used each month, kWh"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis
        dataKey="date"
        [tickFormat]="month"
        [labelFormat]="monthAndYear"
      />
      <mira-y-axis [tickFormat]="kwh" />
      <mira-bar dataKey="usage" name="Usage" fill="#3b82f6" />
      <mira-tooltip />
    </mira-bar-chart>
  `,
})
export class AxesFormatsDemo {
  // In UTC, as the dates below are: a date without a time is midnight in UTC.
  // Each `format` comes bound to its formatter.
  protected readonly month = new Intl.DateTimeFormat('en', {
    month: 'short',
    timeZone: 'UTC',
  }).format

  protected readonly monthAndYear = new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format

  // What a home used each month of a year, in kWh.
  protected readonly year = [
    { date: new Date('2025-01-01'), usage: 380 },
    { date: new Date('2025-02-01'), usage: 340 },
    { date: new Date('2025-03-01'), usage: 320 },
    { date: new Date('2025-04-01'), usage: 280 },
    { date: new Date('2025-05-01'), usage: 250 },
    { date: new Date('2025-06-01'), usage: 230 },
    { date: new Date('2025-07-01'), usage: 240 },
    { date: new Date('2025-08-01'), usage: 240 },
    { date: new Date('2025-09-01'), usage: 260 },
    { date: new Date('2025-10-01'), usage: 300 },
    { date: new Date('2025-11-01'), usage: 340 },
    { date: new Date('2025-12-01'), usage: 390 },
  ]

  protected readonly kwh = (value: number): string =>
    `${value.toLocaleString('en')} kWh`
}
