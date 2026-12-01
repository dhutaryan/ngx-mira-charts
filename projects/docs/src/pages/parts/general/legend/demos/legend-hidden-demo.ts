import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraLegend,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-legend-hidden-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    MiraLegend,
  ],
  template: `
    <button type="button" (click)="solarHidden.set(!solarHidden())">
      {{ solarHidden() ? 'Show' : 'Hide' }} solar
    </button>

    <mira-line-chart
      [data]="day"
      [height]="220"
      ariaLabel="Solar output and home usage, kW"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-line
        dataKey="solar"
        name="Solar"
        stroke="#d97706"
        [(hidden)]="solarHidden"
      />
      <mira-line dataKey="usage" name="Usage" stroke="#3b82f6" />
      <mira-legend toggleable />
    </mira-line-chart>
  `,
  styles: `
    :host {
      display: block;
    }

    button {
      margin-bottom: 8px;
    }
  `,
})
export class LegendHiddenDemo {
  // Solar starts hidden, and the button and the legend both toggle it.
  protected readonly solarHidden = signal(true)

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
