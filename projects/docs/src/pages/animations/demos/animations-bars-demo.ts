import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  inject,
  signal,
} from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraLegend,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// A year at a home with solar panels, in kWh a month: what the panels made,
// and what the home used.
const YEAR = [
  { month: 'Jan', solar: 120, usage: 380 },
  { month: 'Feb', solar: 200, usage: 340 },
  { month: 'Mar', solar: 380, usage: 320 },
  { month: 'Apr', solar: 520, usage: 280 },
  { month: 'May', solar: 640, usage: 250 },
  { month: 'Jun', solar: 660, usage: 230 },
  { month: 'Jul', solar: 680, usage: 240 },
  { month: 'Aug', solar: 580, usage: 240 },
  { month: 'Sep', solar: 420, usage: 260 },
  { month: 'Oct', solar: 260, usage: 300 },
  { month: 'Nov', solar: 130, usage: 340 },
  { month: 'Dec', solar: 90, usage: 390 },
]

@Component({
  selector: 'app-animations-bars-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    MiraTooltip,
    MiraLegend,
  ],
  template: `
    <button type="button" (click)="anotherYear()">Another year</button>
    <button type="button" (click)="drawAgain()">Draw again</button>

    @if (shown()) {
      <mira-bar-chart
        [data]="year()"
        ariaLabel="Solar output and the home's usage, kWh a month"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="month" />
        <mira-y-axis />
        <mira-bar dataKey="solar" name="Solar" fill="#d97706" />
        <mira-bar dataKey="usage" name="Usage" fill="#3b82f6" />
        <mira-tooltip />
        <mira-legend toggleable />
      </mira-bar-chart>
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
export class AnimationsBarsDemo {
  protected readonly year = signal(YEAR)
  // Whether the chart is there: gone for a moment, it's drawn anew.
  protected readonly shown = signal(true)

  readonly #injector = inject(Injector)

  // A cloudier or a sunnier year, and the home using more or less.
  protected anotherYear(): void {
    this.year.set(
      YEAR.map((row) => ({
        ...row,
        solar: Math.round(row.solar * (0.5 + Math.random() * 0.8)),
        usage: Math.round(row.usage * (0.7 + Math.random() * 0.6)),
      })),
    )
  }

  // A new chart, drawn as on a first render, once this one has gone.
  protected drawAgain(): void {
    this.shown.set(false)
    afterNextRender(() => this.shown.set(true), { injector: this.#injector })
  }
}
