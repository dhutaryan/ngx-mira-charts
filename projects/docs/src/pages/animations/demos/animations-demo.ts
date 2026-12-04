import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  inject,
  signal,
} from '@angular/core'
import {
  MiraArea,
  MiraCartesianGrid,
  MiraCursor,
  MiraLegend,
  MiraLine,
  MiraLineChart,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// A day at a home with solar panels, in kW every two hours: what the panels
// made, and what the home used.
const DAY = [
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

@Component({
  selector: 'app-animations-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraArea,
    MiraLine,
    MiraTooltip,
    MiraLegend,
  ],
  template: `
    <button type="button" (click)="anotherDay()">Another day</button>
    <button type="button" (click)="drawAgain()">Draw again</button>

    @if (shown()) {
      <mira-line-chart
        [data]="day()"
        ariaLabel="Solar output and the home's usage, kW"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-area dataKey="solar" name="Solar" stroke="#d97706" />
        <mira-line dataKey="usage" name="Usage" stroke="#3b82f6" />
        <mira-tooltip />
        <mira-legend toggleable />
      </mira-line-chart>
    }
  `,
  styles: `
    :host {
      display: block;
    }

    button {
      margin: 0 8px 8px 0;
    }
  `,
})
export class AnimationsDemo {
  protected readonly day = signal(DAY)
  // Whether the chart is there: gone for a moment, it's drawn anew.
  protected readonly shown = signal(true)

  readonly #injector = inject(Injector)

  // A cloudier or a sunnier day, and the home using more or less.
  protected anotherDay(): void {
    this.day.set(
      DAY.map((row) => ({
        ...row,
        solar: Math.round(row.solar * (0.4 + Math.random()) * 10) / 10,
        usage: Math.round(row.usage * (0.6 + Math.random() * 0.8) * 10) / 10,
      })),
    )
  }

  // A new chart, drawn as on a first render, once this one has gone.
  protected drawAgain(): void {
    this.shown.set(false)
    afterNextRender(() => this.shown.set(true), { injector: this.#injector })
  }
}
