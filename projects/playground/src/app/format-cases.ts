import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
} from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraLine,
  MiraLineChart,
  MiraPie,
  MiraPieChart,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

import { CardTooltip } from './card-tooltip'
import { OpenAt } from './open-at'

const MONTH = new Intl.DateTimeFormat('en', { month: 'short' })
const MONTH_AND_YEAR = new Intl.DateTimeFormat('en', {
  month: 'long',
  year: 'numeric',
})

// The home's first half year: what it used, in kWh, and the price of a kWh, in
// €. Each month as a Date, and as a text.
const MONTHS = [
  { usage: 380, price: 0.34 },
  { usage: 340, price: 0.33 },
  { usage: 320, price: 0.31 },
  { usage: 280, price: 0.29 },
  { usage: 250, price: 0.27 },
  { usage: 230, price: 0.26 },
].map((row, index) => {
  const date = new Date(2026, index, 1)

  return { ...row, date, month: MONTH.format(date) }
})

// What the home used each year, in kWh.
const YEARS = [
  { year: '2021', usage: 4120 },
  { year: '2022', usage: 3980 },
  { year: '2023', usage: 3610 },
  { year: '2024', usage: 3450 },
  { year: '2025', usage: 3300 },
]

// What a year's energy went to, in kWh.
const USES = [
  { use: 'Heating', energy: 3200 },
  { use: 'Car', energy: 2100 },
  { use: 'Hot water', energy: 1400 },
  { use: 'Cooking', energy: 600 },
]

/**
 * #60: where each text in a chart takes its format from, marked in the markup
 * under it.
 */
@Component({
  selector: 'app-format-cases',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The marks reach into the charts: the tooltip's own box, the axis' labels.
  encapsulation: ViewEncapsulation.None,
  imports: [
    CardTooltip,
    MiraBar,
    MiraBarChart,
    MiraCartesianGrid,
    MiraLine,
    MiraLineChart,
    MiraPie,
    MiraPieChart,
    MiraTooltip,
    MiraXAxis,
    MiraYAxis,
    OpenAt,
  ],
  templateUrl: './format-cases.html',
  styles: `
    .format-cases {
      h3 {
        margin: 32px 0 4px;
        font-size: 1rem;
      }

      p {
        max-width: 70ch;
        margin: 0 0 12px;
        font-size: 0.875rem;
      }

      table {
        border-collapse: collapse;
        font-size: 0.875rem;
      }

      th,
      td {
        padding: 4px 16px 4px 0;
        border-bottom: 1px solid light-dark(#ddd, #333);
        text-align: start;
      }

      .charts {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
        gap: 16px 24px;
      }

      figure {
        margin: 0;
      }

      figcaption {
        margin-bottom: 4px;
        font-size: 0.875rem;
        font-weight: 600;
      }

      pre {
        margin: 4px 0 0;
        overflow-x: auto;
        font-size: 0.75rem;
        line-height: 1.5;
      }

      mark,
      .marked-values .mira-tooltip-value,
      .marked-values .card b,
      .marked-title .mira-tooltip-label {
        padding: 0 4px;
        border-radius: 3px;
        background: var(--mark-background);
        color: var(--mark-color);
      }

      .marked-x .mira-x-axis text,
      .marked-y .mira-y-axis text {
        fill: var(--mark-color);
        font-weight: 600;
      }

      .wrong {
        --mark-background: light-dark(#fee2e2, #7f1d1d);
        --mark-color: light-dark(#b91c1c, #fecaca);
      }

      .right {
        --mark-background: light-dark(#dcfce7, #14532d);
        --mark-color: light-dark(#166534, #bbf7d0);
      }

      figcaption {
        color: var(--mark-color);
      }
    }
  `,
})
export class FormatCases {
  protected readonly months = MONTHS
  protected readonly years = YEARS
  protected readonly uses = USES

  protected readonly euros = new Intl.NumberFormat('en', {
    style: 'currency',
    currency: 'EUR',
  }).format

  protected readonly compact = new Intl.NumberFormat('en', {
    notation: 'compact',
  }).format

  protected readonly month = MONTH.format
  protected readonly monthAndYear = MONTH_AND_YEAR.format

  protected readonly kwh = (value: number): string =>
    `${value.toLocaleString('en')} kWh`
}
