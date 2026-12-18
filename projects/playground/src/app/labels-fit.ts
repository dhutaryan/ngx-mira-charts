import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// December 2026: what the home used each day, in kWh, by the day's number.
const DAYS = Array.from({ length: 31 }, (_, index) => ({
  day: String(index + 1),
  usage: Math.round(12 + 4 * Math.sin(index / 3) + (index % 7 > 4 ? 3 : 0)),
}))

// A winter's day, hour by hour: what the home used, in kWh.
const HOURS = Array.from({ length: 24 }, (_, hour) => ({
  hour: `${String(hour).padStart(2, '0')}:00`,
  usage:
    Math.round(
      (0.6 +
        (hour > 6 && hour < 9 ? 1.4 : 0) +
        (hour > 16 && hour < 22 ? 1.8 : 0)) *
        10,
    ) / 10,
}))

// The same days and hours, with their numbers, for a number axis given the
// ticks to keep.
const DAY_NUMBERS = DAYS.map((row, index) => ({ ...row, number: index + 1 }))
const HOUR_NUMBERS = HOURS.map((row, hour) => ({ ...row, number: hour }))

// The indexes of `count` data whose labels a way of picking keeps, where
// every `step`th label fits.
type Picking = (count: number, step: number) => number[]

const indexes = (count: number): number[] =>
  Array.from({ length: count }, (_, index) => index)

// Every step-th, from the first.
const fromFirst: Picking = (count, step) =>
  indexes(count).filter((index) => index % step === 0)

// Those, but the last one always, and none closer to it than a step.
const withLast: Picking = (count, step) => [
  ...fromFirst(count, step).filter((index) => count - 1 - index >= step),
  count - 1,
]

// Every n-th from the first, n the smallest step from `step` up that lands on
// the last.
const landingOnLast: Picking = (count, step) =>
  fromFirst(
    count,
    indexes(count).find((n) => n >= step && (count - 1) % n === 0) ?? count - 1,
  )

// As many as every step-th keeps, spread from the first to the last, each at
// the nearest datum.
const spread: Picking = (count, step) => {
  const labels = Math.floor((count - 1) / step) + 1

  return indexes(labels).map((index) =>
    Math.round((index * (count - 1)) / (labels - 1)),
  )
}

// A way of picking the labels to keep: the days it keeps of 31 where every
// 4th fits, and the hours of 24 where every 3rd does.
type Keeping = {
  readonly label: string
  readonly note: string
  readonly proposed: boolean
  readonly days: readonly number[]
  readonly hours: readonly number[]
}

const keepingOf = (
  label: string,
  note: string,
  pick: Picking,
  proposed = false,
): Keeping => ({
  label,
  note,
  proposed,
  days: pick(31, 4).map((index) => index + 1),
  hours: pick(24, 3),
})

const KEEPINGS: readonly Keeping[] = [
  keepingOf(
    'every nth, from the first',
    "Chart.js, ECharts, Highcharts and ngx-charts do this by default: the step is even, and the last label is left out where the step doesn't land on it.",
    fromFirst,
    true,
  ),
  keepingOf(
    'both ends, a longer last gap',
    "Recharts' preserveStartEnd and ECharts' showMaxLabel, neither the default: the last label always, and the one before it left out where it's too close. Users complained of that gap (Recharts #1614); Chart.js did it by default, and stopped in 2.8.",
    withLast,
  ),
  keepingOf(
    'a step that lands on both ends',
    'Nobody: an even step with both ends, but only where the data less one divide by it. 30 days do by 5; 23 hours divide by nothing, so only 00:00 and 23:00 are left.',
    landingOnLast,
  ),
  keepingOf(
    'both ends, the rest spread evenly',
    'Nobody: both ends, as many labels as every nth gives, each at the nearest datum: steps of 4 and 5 days mixed, and hours 07:00, 10:00, 13:00…',
    spread,
  ),
]

// A heat pump's power, in kW, by the temperature outdoors, in °C, every 2.5 °C
// from -10 to 25.
const HEAT_PUMP = Array.from({ length: 15 }, (_, index) => {
  const outdoor = -10 + index * 2.5

  return { outdoor, power: Math.round((3.2 - 0.08 * (outdoor + 10)) * 10) / 10 }
})

// 2026 day by day, at each day's midnight in UTC: what the home used, in kWh.
const YEAR = Array.from({ length: 365 }, (_, index) => ({
  time: Date.UTC(2026, 0, 1 + index),
  usage: Math.round(14 + 6 * Math.cos((index / 365) * 2 * Math.PI)),
}))

// The first of each month.
const MONTH_STARTS = Array.from({ length: 12 }, (_, month) =>
  Date.UTC(2026, month, 1),
)

// A home's year, in kWh: what each appliance used.
const APPLIANCES = [
  { appliance: 'Heat pump', usage: 3400 },
  { appliance: 'Electric car charger', usage: 2600 },
  { appliance: 'Water heater', usage: 1500 },
  { appliance: 'Fridge and freezer', usage: 650 },
  { appliance: 'Washing machine and dryer', usage: 520 },
  { appliance: 'Lighting', usage: 280 },
]

// What each of the roof's 30 panels made in a year, in kWh: three rows of
// ten, the lower rows in the shade a little longer.
const PANELS = ['A', 'B', 'C'].flatMap((row, rowIndex) =>
  Array.from({ length: 10 }, (_, index) => ({
    panel: `${row}${index + 1}`,
    output: 320 - rowIndex * 30 - Math.abs(index - 4.5) * 4,
  })),
)

// The battery's charge over a day, in %, every four hours.
const BATTERY = [
  { hour: '00:00', charge: 62 },
  { hour: '04:00', charge: 41 },
  { hour: '08:00', charge: 28 },
  { hour: '12:00', charge: 74 },
  { hour: '16:00', charge: 95 },
  { hour: '20:00', charge: 70 },
]

/**
 * #27: labels that run into each other along x, and down y, at a width of
 * your own, with stand-ins made from outside for what the axes could do
 * instead.
 */
@Component({
  selector: 'app-labels-fit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBar,
    MiraBarChart,
    MiraCartesianGrid,
    MiraLine,
    MiraLineChart,
    MiraXAxis,
    MiraYAxis,
  ],
  templateUrl: './labels-fit.html',
  styles: `
    h3 {
      margin: 32px 0 4px;
      font-size: 1rem;
    }

    p {
      max-width: 70ch;
      margin: 0 0 12px;
      font-size: 0.875rem;
    }

    .width {
      display: flex;
      gap: 8px;
      align-items: center;
      font-size: 0.875rem;
    }

    .cases {
      display: flex;
      flex-wrap: wrap;
      gap: 16px 24px;
      margin-top: 8px;
    }

    figure {
      margin: 0;
    }

    figcaption {
      max-width: var(--case-width);
      margin-bottom: 4px;
      font-size: 0.875rem;
    }

    b {
      padding: 0 4px;
      border-radius: 3px;
    }

    .now {
      background: light-dark(#fee2e2, #7f1d1d);
      color: light-dark(#b91c1c, #fecaca);
    }

    .other {
      background: light-dark(#fef3c7, #78350f);
      color: light-dark(#92400e, #fde68a);
    }

    .proposed {
      background: light-dark(#dcfce7, #14532d);
      color: light-dark(#15803d, #bbf7d0);
    }

    .apart {
      background: light-dark(#e5e7eb, #374151);
      color: light-dark(#374151, #e5e7eb);
    }
  `,
})
export class LabelsFit {
  // How wide every chart here is, in px.
  protected readonly width = signal(320)

  // Which labels the stand-ins of 1–2 keep.
  protected readonly keeping = signal(KEEPINGS[0])

  protected readonly days = DAYS
  protected readonly hours = HOURS
  protected readonly dayNumbers = DAY_NUMBERS
  protected readonly hourNumbers = HOUR_NUMBERS
  protected readonly heatPump = HEAT_PUMP
  protected readonly year = YEAR
  protected readonly monthStarts = MONTH_STARTS
  protected readonly appliances = APPLIANCES
  protected readonly panels = PANELS
  protected readonly battery = BATTERY

  protected readonly month = new Intl.DateTimeFormat('en', {
    month: 'short',
    timeZone: 'UTC',
  }).format

  protected readonly celsius = (value: number): string =>
    `${value.toLocaleString('en')} °C`

  protected readonly hourOf = (hour: number): string =>
    `${String(hour).padStart(2, '0')}:00`

  protected nextKeeping(): void {
    const index = KEEPINGS.indexOf(this.keeping())

    this.keeping.set(KEEPINGS[(index + 1) % KEEPINGS.length])
  }
}
