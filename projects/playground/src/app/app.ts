import { NgTemplateOutlet } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core'
import {
  type LegendPosition,
  type LineCurve,
  MiraArea,
  MiraAreaChart,
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraLegend,
  MiraLegendItemContent,
  MiraLine,
  MiraLineChart,
  MiraPie,
  MiraPieChart,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

import { AverageLine } from './average-line'
import { AxisRange } from './axis-range'
import { CardTooltip } from './card-tooltip'
import { ComboCharts } from './combo-charts'
import { FormatCases } from './format-cases'
import { HorizontalBars } from './horizontal-bars'
import { LabelsFit } from './labels-fit'
import { NumberAxisCases } from './number-axis-cases'
import { TouchCases } from './touch-cases'

type Visits = {
  name: string
  uv: number | null
  pv: number
}

const SAMPLE: readonly Visits[] = [
  { name: 'Page A', uv: 4000, pv: 2400 },
  { name: 'Page B', uv: 3000, pv: 1398 },
  { name: 'Page C', uv: 2000, pv: 9800 },
  { name: 'Page D', uv: 2780, pv: -3908 },
  { name: 'Page E', uv: -1890, pv: 4800 },
  { name: 'Page F', uv: 2390, pv: 3800 },
  { name: 'Page G', uv: 3490, pv: 4300 },
]

// Where the line chart's legend goes: at an edge of the chart, or above it,
// through `[for]`, where its position picks only its layout.
type LegendPlace = {
  readonly label: string
  readonly position: LegendPosition
  readonly outside: boolean
}

const LEGEND_PLACES: readonly LegendPlace[] = [
  { label: 'bottom', position: 'bottom', outside: false },
  { label: 'right', position: 'right', outside: false },
  { label: 'top', position: 'top', outside: false },
  { label: 'left', position: 'left', outside: false },
  { label: 'above the chart, in rows', position: 'bottom', outside: true },
  { label: 'above the chart, in a column', position: 'right', outside: true },
]

// The area chart's fill opacities to compare: none set first, for the
// default, which differs with a gradient.
const AREA_OPACITIES = [undefined, 0.1, 0.2, 0.4, 0.6]

// #7: a home's energy over half a year, in kWh. What it used came from its
// solar panels and from the grid (usage is the two together), its battery
// gave some back, its car charged from both, and what it sold to the grid is
// below zero.
type EnergyMonth = {
  readonly month: string
  readonly solar: number
  readonly grid: number | null
  readonly usage: number
  readonly battery: number
  readonly export: number
  readonly carSolar: number
  readonly carGrid: number
  readonly lastYear: number
}

const ENERGY: readonly EnergyMonth[] = [
  {
    month: 'Jan',
    solar: 0,
    grid: 410,
    usage: 410,
    battery: 30,
    export: 0,
    carSolar: 0,
    carGrid: 120,
    lastYear: 450,
  },
  {
    month: 'Mar',
    solar: 120,
    grid: 260,
    usage: 380,
    battery: 60,
    export: -40,
    carSolar: 30,
    carGrid: 90,
    lastYear: 400,
  },
  {
    month: 'May',
    solar: 260,
    grid: 110,
    usage: 370,
    battery: 90,
    export: -210,
    carSolar: 70,
    carGrid: 40,
    lastYear: 350,
  },
  {
    month: 'Jul',
    solar: 300,
    grid: 80,
    usage: 380,
    battery: 100,
    export: -260,
    carSolar: 90,
    carGrid: 20,
    lastYear: 370,
  },
  {
    month: 'Sep',
    solar: 180,
    grid: 170,
    usage: 350,
    battery: 70,
    export: -90,
    carSolar: 50,
    carGrid: 60,
    lastYear: 380,
  },
  {
    month: 'Nov',
    solar: 0,
    grid: 390,
    usage: 390,
    battery: 20,
    export: 0,
    carSolar: 0,
    carGrid: 110,
    lastYear: 430,
  },
]

// The same half year, with no grid reading in May.
const ENERGY_GAP: readonly EnergyMonth[] = ENERGY.map((row) =>
  row.month === 'May' ? { ...row, grid: null } : row,
)

// Sums floating point gets wrong: 0.2 + 0.4 is 0.6000000000000001, and
// 0.1 + 0.2 is 0.30000000000000004.
const DECIMALS = [
  { month: 'Jan', a: 0.2, b: 0.4 },
  { month: 'Feb', a: 0.1, b: 0.2 },
  { month: 'Mar', a: 0.3, b: 0.3 },
]

// #7: a day of the same home, in kW every two hours: what it used from its
// solar panels and from the grid, and what it sold, below zero. The grid
// gives nothing at noon, and nothing is sold at night.
type PowerHour = {
  readonly hour: string
  readonly solar: number
  readonly grid: number | null
  readonly export: number
}

const DAY: readonly PowerHour[] = [
  { hour: '00', solar: 0, grid: 0.6, export: 0 },
  { hour: '02', solar: 0, grid: 0.5, export: 0 },
  { hour: '04', solar: 0, grid: 0.5, export: 0 },
  { hour: '06', solar: 0.3, grid: 0.7, export: 0 },
  { hour: '08', solar: 1.2, grid: 0.4, export: -0.3 },
  { hour: '10', solar: 1.9, grid: 0.1, export: -1.4 },
  { hour: '12', solar: 2.2, grid: 0, export: -2.1 },
  { hour: '14', solar: 1.8, grid: 0, export: -1.6 },
  { hour: '16', solar: 1.1, grid: 0.3, export: -0.4 },
  { hour: '18', solar: 0.3, grid: 1.2, export: 0 },
  { hour: '20', solar: 0, grid: 1.4, export: 0 },
  { hour: '22', solar: 0, grid: 0.9, export: 0 },
]

// The same day, with no grid reading at 18:00.
const DAY_GAP: readonly PowerHour[] = DAY.map((row) =>
  row.hour === '18' ? { ...row, grid: null } : row,
)

// The docs' day split in two: the grid gives nothing from 08:00 to 16:00,
// beside values that turn, where a monotone stack dips.
const DAY_PARTS = [
  { hour: '00', fromSolar: 0, fromGrid: 0.4 },
  { hour: '02', fromSolar: 0, fromGrid: 0.3 },
  { hour: '04', fromSolar: 0, fromGrid: 0.3 },
  { hour: '06', fromSolar: 0.3, fromGrid: 0.6 },
  { hour: '08', fromSolar: 1.4, fromGrid: 0 },
  { hour: '10', fromSolar: 0.8, fromGrid: 0 },
  { hour: '12', fromSolar: 1.1, fromGrid: 0 },
  { hour: '14', fromSolar: 0.9, fromGrid: 0 },
  { hour: '16', fromSolar: 1.2, fromGrid: 0 },
  { hour: '18', fromSolar: 0.6, fromGrid: 1.7 },
  { hour: '20', fromSolar: 0, fromGrid: 2 },
  { hour: '22', fromSolar: 0, fromGrid: 0.9 },
]

// #11: the series of a busy chart, none with a color of its own. The first
// four are drawn from the start; solar and wind come and go; the last seven
// take the chart past the palette's eight.
const PALETTE_BASE = ['usage', 'grid', 'battery'] as const
const PALETTE_MORE = [
  'heat',
  'car',
  'pool',
  'garden',
  'office',
  'kitchen',
  'garage',
] as const

// A value for each of them over half a year, in kWh, apart enough to tell.
const PALETTE_DATA = ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'].map(
  (month, row) => ({
    month,
    ...Object.fromEntries(
      ['solar', ...PALETTE_BASE, 'wind', ...PALETTE_MORE].map((key, series) => [
        key,
        Math.round(120 + 60 * Math.sin(row * 0.9 + series * 1.3) + series * 25),
      ]),
    ),
  }),
)

// #17: a home's power over some days, in kW a day: what its solar panels and
// its wind turbine gave, and what it took from the grid.
type PowerDay = {
  readonly day: string
  readonly solar: number | null
  readonly wind: number
  readonly grid: number
}

// A day with values of its own, a decimal each.
function randomDay(index: number): PowerDay {
  const decimal = (max: number): number =>
    Math.round(Math.random() * max * 10) / 10

  return {
    day: `Day ${index + 1}`,
    solar: decimal(6),
    wind: decimal(4),
    grid: 1 + decimal(4),
  }
}

// #8: what a home's energy went to over a year, in kWh, and the year before.
type EnergyUse = {
  readonly use: string
  readonly kwh: number | null
  readonly lastYear: number | null
}

// The pie's data to go through: five uses; one alone, the whole pie; and
// some with no value above zero, which get no slice.
const ENERGY_USES: ReadonlyArray<{
  readonly label: string
  readonly data: readonly EnergyUse[]
}> = [
  {
    label: 'five uses',
    data: [
      { use: 'Heating', kwh: 3200, lastYear: 3900 },
      { use: 'Hot water', kwh: 1400, lastYear: 1500 },
      { use: 'Car', kwh: 2100, lastYear: 600 },
      { use: 'Cooking', kwh: 600, lastYear: 650 },
      { use: 'Washing', kwh: 450, lastYear: 500 },
    ],
  },
  {
    label: 'one use',
    data: [{ use: 'Heating', kwh: 3200, lastYear: 3900 }],
  },
  {
    label: 'some with none',
    data: [
      { use: 'Heating', kwh: 3200, lastYear: 3900 },
      { use: 'Hot water', kwh: 0, lastYear: 1500 },
      { use: 'Car', kwh: null, lastYear: null },
      { use: 'Cooking', kwh: -600, lastYear: 650 },
      { use: 'Washing', kwh: 450, lastYear: 0 },
    ],
  },
]

// #8: the pie's hole to go through: none, a share of its room, or px.
const PIE_HOLES: ReadonlyArray<{
  readonly label: string
  readonly radius: number | string | undefined
}> = [
  { label: 'none', radius: undefined },
  { label: '60%', radius: '60%' },
  { label: '40px', radius: 40 },
]

// #8: the names the pies hide to go through.
const PIE_HIDDEN: ReadonlyArray<readonly string[]> = [
  [],
  ['Car'],
  ['Car', 'Heating'],
]

// About the spread of the sample, below zero as well as above.
function randomValue(): number {
  return Math.round(Math.random() * 14_000) - 4_000
}

@Component({
  selector: 'app-root',
  imports: [
    MiraLineChart,
    MiraBarChart,
    MiraAreaChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    MiraBar,
    MiraArea,
    MiraPieChart,
    MiraPie,
    AverageLine,
    MiraTooltip,
    CardTooltip,
    MiraLegend,
    MiraLegendItemContent,
    NgTemplateOutlet,
    NumberAxisCases,
    ComboCharts,
    HorizontalBars,
    AxisRange,
    FormatCases,
    LabelsFit,
    TouchCases,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  /** #8: which of the pie's data it shows. */
  protected readonly energyUsesIndex = signal(0)

  /** #8: the pie chart's data, and what it's called. */
  protected readonly energyUses = computed(
    () => ENERGY_USES[this.energyUsesIndex()],
  )

  /** #8: whether heating is in the pies' data: the other uses keep colors. */
  protected readonly pieHeating = signal(true)

  /** #8: whether the car's slices have a gray of their own. */
  protected readonly pieCarGray = signal(false)

  /** #8: the pies' data, heating in it or not, the car gray or not. */
  protected readonly pieData = computed(() =>
    this.energyUses()
      .data.filter((row) => this.pieHeating() || row.use !== 'Heating')
      .map((row) =>
        this.pieCarGray() && row.use === 'Car'
          ? { ...row, color: '#6b7280' }
          : row,
      ),
  )

  /** #8: which of the holes the first pie has. */
  protected readonly pieHoleIndex = signal(0)

  /** #8: the first pie's hole, and what it's called. */
  protected readonly pieHole = computed(() => PIE_HOLES[this.pieHoleIndex()])

  /** #8: the names the pies hide, bound both ways. */
  protected readonly pieHidden = signal<string[]>([])

  /** #8: whether the pies move their slices. */
  protected readonly pieAnimated = signal(true)

  /** #8: whether the pies' slices move slowly, to watch them. */
  protected readonly pieSlow = signal(false)

  /** #8: whether the pies are on the page: out and in again, they sweep in. */
  protected readonly pieShown = signal(true)

  protected readonly visits = signal<readonly Visits[]>(SAMPLE)
  protected readonly showPv = signal(true)
  protected readonly dots = signal(true)
  protected readonly gaps = signal(false)
  protected readonly curve = signal<LineCurve>('linear')
  protected readonly dark = signal(false)
  /** The library's own box, or the playground's card. */
  protected readonly cardTooltip = signal(false)
  /**
   * Whether uv is hidden, in both charts: bound both ways, so a click on its
   * item in either legend hides it in the other one too, and shows here. The
   * average of uv goes with it.
   */
  protected readonly uvHidden = signal(false)
  /** Where the line chart's legend goes: an index into the places. */
  protected readonly legendPlaceIndex = signal(0)
  /** The bar chart's legend with its own items, or with the app's chips. */
  protected readonly chips = signal(false)
  /** The size of the legends' and the tooltips' text. */
  protected readonly fontSize = signal('0.75rem')
  /** The page running left to right, or right to left. */
  protected readonly rtl = signal(false)
  /** How opaque the area chart's areas are, or none set. */
  protected readonly areaOpacity = signal(AREA_OPACITIES[0])
  /** Whether the area chart's areas fade out toward zero. */
  protected readonly areaGradient = signal(false)
  /**
   * Whether the area chart's areas mark each value with a dot: off, as by
   * default.
   */
  protected readonly areaDots = signal(false)
  /** pv in the area chart as a line, beside the uv area, or as an area. */
  protected readonly pvLine = signal(false)
  /** #7: the cases' series in their stacks, or each on zero. */
  protected readonly stacked = signal(true)
  protected readonly energy = ENERGY
  protected readonly energyGap = ENERGY_GAP
  protected readonly decimals = DECIMALS
  protected readonly day = DAY
  protected readonly dayGap = DAY_GAP
  /** #7: the monotone stack of areas with one curve, or the grid's linear. */
  protected readonly mixedCurves = signal(false)
  protected readonly dayParts = DAY_PARTS
  /** #7: case 15's stack smooth, where it dips, or straight. */
  protected readonly smoothStack = signal(true)
  /**
   * #1: whether case 1's last year marks the value under the pointer too, or
   * only usage does.
   */
  protected readonly lastYearDot = signal(false)
  /** #11: whether solar, the first series, is in the charts. */
  protected readonly paletteSolar = signal(true)
  /** #11: whether wind is in the charts, after battery. */
  protected readonly paletteWind = signal(false)
  /** #11: usage in a gray of its own, or in a color from the palette. */
  protected readonly paletteGray = signal(false)
  /** #11: seven more series, past the palette's eight. */
  protected readonly paletteMore = signal(false)
  /** #11: the app's colors 9 to 12, or the palette's from the first again. */
  protected readonly paletteAppColors = signal(false)
  protected readonly paletteData = PALETTE_DATA
  /** #17: the days the chart of animations shows. */
  protected readonly animationDays = signal<readonly PowerDay[]>(
    Array.from({ length: 7 }, (_, index) => randomDay(index)),
  )

  /** #17: whether solar has no reading on the third day. */
  protected readonly animationGap = signal(false)
  /** #17: whether solar and wind stack. */
  protected readonly animationStacked = signal(false)
  /** #17: the chart's `animated`. */
  protected readonly animated = signal(true)
  /** #17: a move slow enough to watch, or the default. */
  protected readonly animationSlow = signal(false)
  /** #17: the chart in a narrower container, which it resizes to at once. */
  protected readonly animationNarrow = signal(false)
  /** #17: whether the charts are on the page; off for a frame to draw anew. */
  protected readonly animationShown = signal(true)

  /** #17: the days, less solar's third reading with the gap on. */
  protected readonly animationRows = computed(() =>
    this.animationGap()
      ? this.animationDays().map((row, index) =>
          index === 2 ? { ...row, solar: null } : row,
        )
      : this.animationDays(),
  )

  /** #11: the series of the palette's charts, in the order they're written. */
  protected readonly paletteKeys = computed(() => [
    ...(this.paletteSolar() ? ['solar'] : []),
    ...PALETTE_BASE,
    ...(this.paletteWind() ? ['wind'] : []),
    ...(this.paletteMore() ? PALETTE_MORE : []),
  ])

  protected readonly legendPlace = computed(
    () => LEGEND_PLACES[this.legendPlaceIndex()],
  )

  /**
   * With gaps on, every third uv goes missing: the line breaks there, and the
   * bar leaves its place empty.
   */
  protected readonly data = computed(() =>
    this.gaps()
      ? this.visits().map((row, index) =>
          index % 3 === 1 ? { ...row, uv: null } : row,
        )
      : this.visits(),
  )

  constructor() {
    const root = inject(DOCUMENT).documentElement

    // The charts take their colors from the page's color scheme.
    effect(() => {
      root.style.colorScheme = this.dark() ? 'dark' : 'light'
    })
  }

  /** The stack `id` while stacks are on, and `''`, no stack, while off. */
  protected stack(id: string): string {
    return this.stacked() ? id : ''
  }

  protected nextAreaOpacity(): void {
    this.areaOpacity.update(
      (opacity) =>
        AREA_OPACITIES[
          (AREA_OPACITIES.indexOf(opacity) + 1) % AREA_OPACITIES.length
        ],
    )
  }

  /** #8: the next of the pie's data. */
  protected nextEnergyUses(): void {
    this.energyUsesIndex.update((index) => (index + 1) % ENERGY_USES.length)
  }

  /** #8: the next of the pie's holes. */
  protected nextPieHole(): void {
    this.pieHoleIndex.update((index) => (index + 1) % PIE_HOLES.length)
  }

  /** #8: takes the pies off the page and puts them back, to come in again. */
  protected replayPies(): void {
    this.pieShown.set(false)
    setTimeout(() => this.pieShown.set(true))
  }

  /** #8: the next names for the pies to hide. */
  protected nextPieHidden(): void {
    const shown = this.pieHidden().join()
    const index = PIE_HIDDEN.findIndex((names) => names.join() === shown)

    this.pieHidden.set([...PIE_HIDDEN[(index + 1) % PIE_HIDDEN.length]])
  }

  protected nextLegendPlace(): void {
    this.legendPlaceIndex.update((index) => (index + 1) % LEGEND_PLACES.length)
  }

  protected randomize(): void {
    this.visits.update((rows) =>
      rows.map((row) => ({ ...row, uv: randomValue(), pv: randomValue() })),
    )
  }

  /** #17: the chart drawn anew, as on a first render: its lines draw in. */
  protected redrawAnimations(): void {
    this.animationShown.set(false)
    requestAnimationFrame(() => this.animationShown.set(true))
  }

  /** #17: new values for the same days. */
  protected randomizeDays(): void {
    this.animationDays.update((days) =>
      days.map((_, index) => randomDay(index)),
    )
  }

  /** #17: a day more at the end, or a day less, down to two. */
  protected addDay(): void {
    this.animationDays.update((days) => [...days, randomDay(days.length)])
  }

  protected removeDay(): void {
    this.animationDays.update((days) =>
      days.length > 2 ? days.slice(0, -1) : days,
    )
  }
}
