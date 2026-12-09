import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core'
import {
  MiraCartesianGrid,
  MiraCursor,
  MiraLine,
  MiraLineChart,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000
const YEAR_START = Date.UTC(2026, 0, 1)

// In UTC throughout, so the playground draws the same in every time zone.
const DAY_FORMAT = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const MONTH_FORMAT = new Intl.DateTimeFormat('en', {
  month: 'short',
  timeZone: 'UTC',
})
const HOUR_FORMAT = new Intl.DateTimeFormat('en', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

/** The first of each month, from January, as many as `count`. */
function monthStarts(count: number): readonly number[] {
  return Array.from({ length: count }, (_, month) => Date.UTC(2026, month, 1))
}

// Case 1: a home's meter, read on Thursdays, at a steady 13 kWh a day, with
// no readings for seven weeks in February and twelve in spring: the days
// after January 1, and the kWh used since then.
const READING_DAYS: ReadonlyArray<readonly [day: number, kwh: number]> = [
  [0, 0],
  [7, 93],
  [14, 180],
  [21, 276],
  [70, 905],
  [77, 996],
  [84, 1090],
  [91, 1178],
  [176, 2290],
  [183, 2380],
  [190, 2468],
]

const READINGS = READING_DAYS.map(([day, kwh]) => {
  const time = YEAR_START + day * DAY_MS

  return { time, label: DAY_FORMAT.format(time), kwh }
})

// Case 2: one day in January, in °C: indoors from a thermostat every three
// hours, outdoors from a weather service at moments of its own. Both go in
// one list of rows, in the order of their times, each row with one of the
// two.
const TEMPERATURE_DAY = Date.UTC(2026, 0, 15)
const INDOOR: ReadonlyArray<readonly [minute: number, celsius: number]> = [
  [0, 19],
  [180, 18.6],
  [360, 18.4],
  [540, 19.6],
  [720, 20.8],
  [900, 21.2],
  [1080, 21],
  [1260, 20.2],
]
const OUTDOOR: ReadonlyArray<readonly [minute: number, celsius: number]> = [
  [90, 2.1],
  [300, 1.4],
  [375, 1.2],
  [760, 6.8],
  [840, 8.1],
  [1160, 4.3],
  [1380, 2.6],
]

const TEMPERATURES = [
  ...INDOOR.map(([minute, indoor]) => ({ minute, indoor })),
  ...OUTDOOR.map(([minute, outdoor]) => ({ minute, outdoor })),
]
  .sort((a, b) => a.minute - b.minute)
  .map(({ minute, ...reading }) => {
    const time = TEMPERATURE_DAY + minute * 60_000

    return { time, label: HOUR_FORMAT.format(time), ...reading }
  })

// Case 3: a home's usage every day of a year, in kWh: more in winter, with a
// wobble from day to day.
const YEAR = Array.from({ length: 365 }, (_, day) => {
  const time = YEAR_START + day * DAY_MS
  const season = 5 * Math.cos((2 * Math.PI * (day - 15)) / 365)
  const wobble = 1.5 * Math.sin(day * 2.3)

  return {
    time,
    label: DAY_FORMAT.format(time),
    kwh: Math.round((11 + season + wobble) * 10) / 10,
  }
})

/**
 * The three cases where dates as categories draw the data wrong, and the
 * same data on a number axis: each datum at its time, with ticks the app
 * picks and formats as dates.
 */
@Component({
  selector: 'app-number-axis-cases',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    MiraTooltip,
  ],
  templateUrl: './number-axis-cases.html',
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

    .wide {
      grid-column: 1 / -1;
    }
  `,
})
export class NumberAxisCases {
  /** Each datum at its time, on a number axis, or in a place of its own. */
  protected readonly byTime = signal(true)
  /** Whether the lines run on over the rows without a value of theirs. */
  protected readonly connectGaps = signal(true)

  protected readonly axisType = computed(() =>
    this.byTime() ? 'number' : 'category',
  )

  protected readonly readings = READINGS
  protected readonly readingTicks = monthStarts(7)
  protected readonly temperatures = TEMPERATURES
  protected readonly temperatureTicks = Array.from(
    { length: 8 },
    (_, step) => TEMPERATURE_DAY + step * 3 * HOUR_MS,
  )

  protected readonly year = YEAR
  protected readonly yearTicks = monthStarts(12)
  // Each `format` comes bound to its formatter.
  protected readonly formatDay = DAY_FORMAT.format
  protected readonly formatMonth = MONTH_FORMAT.format
  protected readonly formatHour = HOUR_FORMAT.format
}
