import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core'
import {
  MiraArea,
  MiraAreaChart,
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraLine,
  MiraLineChart,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// A pupil's scores through the school year, out of 60.
const TESTS = [
  { test: 'Sep', score: 18 },
  { test: 'Nov', score: 22 },
  { test: 'Jan', score: 27 },
  { test: 'Mar', score: 25 },
  { test: 'May', score: 33 },
]

// A living room's temperature through a winter's day, in °C.
const ROOM = [
  { hour: '00', temperature: 20.1 },
  { hour: '03', temperature: 19.4 },
  { hour: '06', temperature: 19.3 },
  { hour: '09', temperature: 21.2 },
  { hour: '12', temperature: 22.6 },
  { hour: '15', temperature: 23.4 },
  { hour: '18', temperature: 22.8 },
  { hour: '21', temperature: 21.7 },
]

// The home's first half year, in kWh: what it used from its solar panels and
// from the grid.
const MONTHS = [
  { month: 'Jan', solar: 40, grid: 380 },
  { month: 'Feb', solar: 90, grid: 270 },
  { month: 'Mar', solar: 150, grid: 150 },
  { month: 'Apr', solar: 180, grid: 60 },
  { month: 'May', solar: 170, grid: 30 },
  { month: 'Jun', solar: 165, grid: 25 },
].map((row) => ({ ...row, usage: row.solar + row.grid }))

// The home's balance with the grid in kWh, what it fed in less what it took,
// and its bill in €, every other month.
const BILLS = [
  { month: 'Jan', balance: -410, bill: 127 },
  { month: 'Mar', balance: -140, bill: 78 },
  { month: 'May', balance: 150, bill: 30 },
  { month: 'Jul', balance: 220, bill: 19 },
  { month: 'Sep', balance: 10, bill: 44 },
  { month: 'Nov', balance: -390, bill: 113 },
]

const BALANCE_AXES = [
  { label: 'min -500, max 500', min: -500, max: 500 },
  {
    label: 'min -500, max 100, zero near the top',
    min: -500,
    max: 100,
  },
  { label: 'by the values', min: undefined, max: undefined },
]

// What the home used in November, in kW, an hour each, with a car charged on
// the 8th and the 17th. Times in UTC, as the axis' ticks and formats are.
const HOUR = 3_600_000
const NOVEMBER = Date.UTC(2026, 10, 1)
const POWER = Array.from({ length: 30 * 24 }, (_, hour) => {
  const peak = (at: number, width: number): number =>
    Math.exp(-((((hour % 24) - at) / width) ** 2))
  const charging =
    Math.floor(hour / 24) === 7 || Math.floor(hour / 24) === 16
      ? 9.6 * peak(21, 1.2)
      : 0
  const used = 0.3 + 0.5 * peak(7.5, 1.6) + peak(19.5, 2.4) + charging

  return {
    time: NOVEMBER + hour * HOUR,
    used: Math.round((used + 0.15 * Math.sin(hour * 7)) * 100) / 100,
  }
})

const DAY = 24 * HOUR
const days = (first: number, count: number, step = 1): number[] =>
  Array.from(
    { length: count },
    (_, index) => NOVEMBER + (first + index * step) * DAY,
  )
const WINDOWS = [
  {
    label: 'the last day',
    min: NOVEMBER + 29 * DAY,
    max: NOVEMBER + 30 * DAY,
    ticks: [0, 6, 12, 18, 24].map((hour) => NOVEMBER + 29 * DAY + hour * HOUR),
    format: { hour: '2-digit', hourCycle: 'h23' },
  },
  {
    label: 'the last week',
    min: NOVEMBER + 23 * DAY,
    max: NOVEMBER + 30 * DAY,
    ticks: days(23, 8),
    format: { day: 'numeric' },
  },
  {
    label: 'by the data, the month',
    min: undefined,
    max: undefined,
    ticks: days(0, 5, 7),
    format: { day: 'numeric', month: 'short' },
  },
] as const

// Today so far: its first 14 hours.
const TODAY = POWER.slice(29 * 24, 29 * 24 + 15)

// A home's year, in kWh: what each appliance used.
const APPLIANCES = [
  { appliance: 'Heat pump', usage: 3400 },
  { appliance: 'Car', usage: 2600 },
  { appliance: 'Water', usage: 1500 },
  { appliance: 'Fridge', usage: 650 },
]

const TEMPERATURE_AXES = [
  {
    label: 'by default, with zero',
    min: undefined,
    max: undefined,
    zero: true,
  },
  { label: 'includeZero off', min: undefined, max: undefined, zero: false },
  { label: 'min 18, max 24', min: 18, max: 24, zero: true },
]

// The item after this one in the list, and the first one after the last.
function next<T>(item: T, items: readonly T[]): T {
  return items[(items.indexOf(item) + 1) % items.length]
}

/**
 * #59: axes that run between ends of your own, `min` and `max`, y axes that
 * leave zero out, and series that run past the ends.
 */
@Component({
  selector: 'app-axis-range',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraArea,
    MiraAreaChart,
    MiraBar,
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraLine,
    MiraLineChart,
    MiraTooltip,
    MiraXAxis,
    MiraYAxis,
  ],
  templateUrl: './axis-range.html',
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
      min-height: 3.9em;
      margin-bottom: 4px;
      font-size: 0.875rem;
    }
  `,
})
export class AxisRange {
  protected readonly outOf60 = signal(true)
  protected readonly tested = signal(true)
  protected readonly temperatureAxis = signal(TEMPERATURE_AXES[0])
  protected readonly pastEnds = signal(true)
  protected readonly balanceAxis = signal(BALANCE_AXES[0])
  protected readonly window = signal<(typeof WINDOWS)[number]>(WINDOWS[0])
  protected readonly wholeDay = signal(true)
  protected readonly applianceEnds = signal(true)

  protected readonly tests = TESTS
  protected readonly room = ROOM
  protected readonly months = MONTHS
  protected readonly bills = BILLS
  protected readonly power = POWER
  protected readonly todayPower = TODAY
  protected readonly todayTicks = WINDOWS[0].ticks
  protected readonly midnight = new Date(NOVEMBER + 29 * DAY)
  protected readonly nextMidnight = new Date(NOVEMBER + 30 * DAY)
  protected readonly appliances = APPLIANCES

  protected readonly windowFormat = computed(
    () =>
      new Intl.DateTimeFormat('en', {
        ...this.window().format,
        timeZone: 'UTC',
      }).format,
  )

  protected readonly moment = new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'UTC',
  }).format

  protected readonly hourOf = new Intl.DateTimeFormat('en', {
    hour: '2-digit',
    hourCycle: 'h23',
    timeZone: 'UTC',
  }).format

  protected readonly euros = new Intl.NumberFormat('en', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format

  protected readonly celsius = (value: number): string => `${value} °C`
  protected readonly fahrenheit = (value: number): string => `${value} °F`

  protected nextWindow(): void {
    this.window.update((window) => next(window, WINDOWS))
  }

  protected nextBalanceAxis(): void {
    this.balanceAxis.update((axis) => next(axis, BALANCE_AXES))
  }

  protected nextTemperatureAxis(): void {
    this.temperatureAxis.update((axis) => next(axis, TEMPERATURE_AXES))
  }
}
