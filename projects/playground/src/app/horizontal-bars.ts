import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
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

import { AverageLine } from './average-line'

// A home's year, in kWh: what each appliance used.
const APPLIANCES = [
  { appliance: 'Heat pump', usage: 3400 },
  { appliance: 'Electric car charger', usage: 2600 },
  { appliance: 'Water heater', usage: 1500 },
  { appliance: 'Fridge and freezer', usage: 650 },
  { appliance: 'Washing machine and dryer', usage: 520 },
  { appliance: 'Lighting', usage: 280 },
]

// Three of them, one with a name longer than a third of the chart.
const POOL = [
  { appliance: 'Heat pump', usage: 3400 },
  { appliance: 'Pool pump, filter and heating system', usage: 900 },
  { appliance: 'Fridge', usage: 650 },
]

// The home's first half year, in kWh: what its panels made, what it used,
// and the balance, usage less solar. Of the usage, what came from the panels
// and what from the grid.
const MONTHS = [
  { month: 'Jan', solar: 40, usage: 420 },
  { month: 'Feb', solar: 90, usage: 360 },
  { month: 'Mar', solar: 210, usage: 300 },
  { month: 'Apr', solar: 330, usage: 240 },
  { month: 'May', solar: 420, usage: 200 },
  { month: 'Jun', solar: 460, usage: 190 },
].map((row) => ({
  ...row,
  balance: row.usage - row.solar,
  ownSolar: Math.min(row.solar, row.usage),
  grid: Math.max(0, row.usage - row.solar),
}))

/**
 * #24: bars across, `<mira-bar-chart horizontal>`, with a button that turns
 * every chart up again and back.
 */
@Component({
  selector: 'app-horizontal-bars',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AverageLine,
    MiraBar,
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraLegend,
    MiraTooltip,
    MiraXAxis,
    MiraYAxis,
  ],
  templateUrl: './horizontal-bars.html',
  styles: `
    .cases {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 16px 24px;
      margin-top: 8px;
    }

    figure {
      margin: 0;
    }

    figcaption {
      margin-bottom: 4px;
      font-size: 0.875rem;
    }
  `,
})
export class HorizontalBars {
  protected readonly horizontal = signal(true)
  protected readonly appliances = APPLIANCES
  protected readonly pool = POOL
  protected readonly months = MONTHS
}
