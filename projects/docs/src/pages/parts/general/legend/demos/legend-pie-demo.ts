import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core'
import { MiraLegend, MiraPie, MiraPieChart } from 'ngx-mira-charts'

@Component({
  selector: 'app-legend-pie-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraPieChart, MiraPie, MiraLegend],
  template: `
    <button type="button" (click)="toggleCar()">
      {{ carHidden() ? 'Show' : 'Hide' }} the car
    </button>

    <mira-pie-chart
      [data]="uses"
      nameKey="use"
      [(hiddenNames)]="hidden"
      [height]="240"
      ariaLabel="What the home's energy went to over a year, kWh"
    >
      <mira-pie dataKey="kwh" name="This year" />
      <mira-legend position="right" toggleable />
    </mira-pie-chart>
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
export class LegendPieDemo {
  // The car starts hidden, and the button and the legend both toggle it.
  protected readonly hidden = signal<string[]>(['Car'])
  protected readonly carHidden = computed(() => this.hidden().includes('Car'))

  // What the energy of a home with solar panels went to over a year, in kWh.
  protected readonly uses = [
    { use: 'Heating', kwh: 3200 },
    { use: 'Hot water', kwh: 1400 },
    { use: 'Car', kwh: 2100 },
    { use: 'Cooking', kwh: 600 },
    { use: 'Washing', kwh: 450 },
  ]

  protected toggleCar(): void {
    this.hidden.update((names) =>
      names.includes('Car')
        ? names.filter((name) => name !== 'Car')
        : [...names, 'Car'],
    )
  }
}
