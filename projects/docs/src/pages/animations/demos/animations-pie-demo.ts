import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core'
import { MiraLegend, MiraPie, MiraPieChart, MiraTooltip } from 'ngx-mira-charts'

// What the energy of a home with solar panels went to over a year, in kWh,
// and the year before, when the car was new.
const USES = [
  { use: 'Heating', kwh: 3200, lastYear: 3900 },
  { use: 'Hot water', kwh: 1400, lastYear: 1500 },
  { use: 'Car', kwh: 2100, lastYear: 600 },
  { use: 'Cooking', kwh: 600, lastYear: 650 },
  { use: 'Washing', kwh: 450, lastYear: 500 },
]

@Component({
  selector: 'app-animations-pie-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraPieChart, MiraPie, MiraTooltip, MiraLegend],
  template: `
    <button type="button" (click)="lastYear.set(!lastYear())">
      {{ lastYear() ? 'This year' : 'The year before' }}
    </button>
    <button type="button" (click)="drawAgain()">Draw again</button>

    @if (shown()) {
      <mira-pie-chart
        [data]="USES"
        nameKey="use"
        [height]="240"
        ariaLabel="What the home's energy went to over a year, kWh"
      >
        <mira-pie [dataKey]="key()" [name]="name()" innerRadius="60%" />
        <mira-tooltip />
        <mira-legend position="right" toggleable />
      </mira-pie-chart>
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
export class AnimationsPieDemo {
  protected readonly USES = USES

  // Whether the pie shows the year before rather than this one, and what
  // the pie then cuts by and calls its values.
  protected readonly lastYear = signal(false)
  protected readonly key = computed(() =>
    this.lastYear() ? 'lastYear' : 'kwh',
  )

  protected readonly name = computed(() =>
    this.lastYear() ? 'The year before' : 'This year',
  )

  // Whether the chart is there: gone for a moment, it's drawn anew.
  protected readonly shown = signal(true)

  readonly #injector = inject(Injector)

  // A new chart, drawn as on a first render, once this one has gone.
  protected drawAgain(): void {
    this.shown.set(false)
    afterNextRender(() => this.shown.set(true), { injector: this.#injector })
  }
}
