import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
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
  selector: 'app-bar-horizontal-turn-demo',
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
    <button type="button" (click)="across.set(!across())">
      {{ across() ? 'Stand the bars up' : 'Lay the bars across' }}
    </button>

    <mira-bar-chart
      [horizontal]="across()"
      [data]="appliances"
      ariaLabel="What each appliance of a home used in a year, kWh"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="appliance" />
      <mira-y-axis dataKey="appliance" />
      <mira-bar dataKey="usage" fill="#3b82f6" />
      <mira-tooltip />
    </mira-bar-chart>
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
export class BarHorizontalTurnDemo {
  // The bars lie across at first, and the button turns them.
  protected readonly across = signal(true)

  // A year at a home: what each appliance used, in kWh, largest first.
  protected readonly appliances = [
    { appliance: 'Heat pump', usage: 3400 },
    { appliance: 'Car charger', usage: 2600 },
    { appliance: 'Water heater', usage: 1500 },
    { appliance: 'Fridge', usage: 650 },
    { appliance: 'Washer', usage: 520 },
    { appliance: 'Lighting', usage: 280 },
  ]
}
