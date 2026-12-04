import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// What a home's solar panels made on a sunny day, in kW, every two hours.
const DAY = [
  { hour: '00:00', solar: 0 },
  { hour: '02:00', solar: 0 },
  { hour: '04:00', solar: 0 },
  { hour: '06:00', solar: 0.3 },
  { hour: '08:00', solar: 1.6 },
  { hour: '10:00', solar: 3.2 },
  { hour: '12:00', solar: 4.1 },
  { hour: '14:00', solar: 3.6 },
  { hour: '16:00', solar: 2.1 },
  { hour: '18:00', solar: 0.6 },
  { hour: '20:00', solar: 0 },
  { hour: '22:00', solar: 0 },
]

@Component({
  selector: 'app-animations-settings-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLineChart, MiraCartesianGrid, MiraXAxis, MiraYAxis, MiraLine],
  template: `
    <div class="controls">
      <label>
        <input
          type="checkbox"
          [checked]="animated()"
          (change)="animated.set(!animated())"
        />
        animated
      </label>
      <label>
        --mira-animation-duration
        <select (change)="duration.set($any($event.target).value)">
          <option value="">unset, 500ms</option>
          <option value="0s">0s</option>
          <option value="300ms">300ms</option>
          <option value="1s">1s</option>
          <option value="2s">2s</option>
        </select>
      </label>
      <button type="button" (click)="anotherDay()">Another day</button>
    </div>

    <mira-line-chart
      [data]="day()"
      [animated]="animated()"
      [style.--mira-animation-duration]="duration() || null"
      [height]="220"
      ariaLabel="Solar output, kW"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-line dataKey="solar" stroke="#d97706" />
    </mira-line-chart>
  `,
  styles: `
    :host {
      display: block;
    }

    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      align-items: center;
      margin-bottom: 8px;
    }
  `,
})
export class AnimationsSettingsDemo {
  protected readonly day = signal(DAY)
  protected readonly animated = signal(true)
  // The duration the chart takes, or '' for none of its own.
  protected readonly duration = signal('')

  // A cloudier or a sunnier day.
  protected anotherDay(): void {
    this.day.set(
      DAY.map((row) => ({
        ...row,
        solar: Math.round(row.solar * (0.4 + Math.random()) * 10) / 10,
      })),
    )
  }
}
