import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// In UTC, as the times below are.
const WEEKDAY = new Intl.DateTimeFormat('en', {
  weekday: 'short',
  timeZone: 'UTC',
})
const HOUR = new Intl.DateTimeFormat('en', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

@Component({
  selector: 'app-axes-window-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLineChart, MiraCartesianGrid, MiraXAxis, MiraYAxis, MiraLine],
  template: `
    <figure>
      <figcaption>From the first reading to the last, the default</figcaption>
      <mira-line-chart
        [data]="readings"
        [height]="200"
        ariaLabel="A home's usage, kW, from Monday to Wednesday afternoon"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis
          type="number"
          dataKey="time"
          [ticks]="midnights"
          [tickFormat]="dayOrHour"
        />
        <mira-y-axis />
        <mira-line dataKey="usage" stroke="#3b82f6" [dot]="false" />
      </mira-line-chart>
    </figure>

    <figure>
      <figcaption>[min]="wednesday" [max]="thursday"</figcaption>
      <mira-line-chart
        [data]="readings"
        [height]="200"
        ariaLabel="A home's usage, kW, on Wednesday, until the afternoon"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis
          type="number"
          dataKey="time"
          [min]="wednesday"
          [max]="thursday"
          [ticks]="hours"
          [tickFormat]="dayOrHour"
        />
        <mira-y-axis />
        <mira-line dataKey="usage" stroke="#3b82f6" [dot]="false" />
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
export class AxesWindowDemo {
  // Where Wednesday starts, and where it ends: a Date, or its time in ms.
  protected readonly wednesday = new Date(Date.UTC(2026, 5, 3))
  protected readonly thursday = new Date(Date.UTC(2026, 5, 4))

  // Midnight on Monday, on Tuesday and on Wednesday.
  protected readonly midnights = [1, 2, 3].map((date) =>
    Date.UTC(2026, 5, date),
  )

  // Wednesday's hours, six apart, the last one the next midnight.
  protected readonly hours = [0, 6, 12, 18, 24].map((hour) =>
    Date.UTC(2026, 5, 3, hour),
  )

  // What a home used, in kW, every two hours: on Monday, when it charged its
  // car in the evening, on Tuesday, and on Wednesday, until 14:00.
  protected readonly readings = [
    [0.3, 0.3, 0.3, 0.7, 1, 0.8, 0.9, 0.8, 1, 8.6, 8.9, 1.2],
    [0.4, 0.3, 0.3, 0.8, 1.1, 0.7, 0.8, 0.7, 1.1, 1.9, 1.6, 0.8],
    [0.4, 0.3, 0.3, 0.7, 1.2, 0.8, 1, 0.8],
  ]
    .flat()
    .map((usage, index) => ({ time: Date.UTC(2026, 5, 1, index * 2), usage }))

  // Writes midnight as the day it starts, and any other time as its hour.
  protected readonly dayOrHour = (time: number): string =>
    (new Date(time).getUTCHours() === 0 ? WEEKDAY : HOUR).format(time)
}
