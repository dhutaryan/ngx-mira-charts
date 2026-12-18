import {
  Directive,
  LOCALE_ID,
  type Signal,
  afterRenderEffect,
  computed,
  contentChildren,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core'

import { type ChartMove, MiraChart } from '../chart'
import type { MiraChartLayer } from '../chart-layer'
import type { LegendItem } from '../legend'
import type { LegendEntry } from '../legend-source'
import { MiraSeries } from '../series'
import { paletteColors } from '../theme'
import type { ChartMargin, PlotArea } from '../types'
import { numberOrTimeAt, valueAt } from '../utils/data'
import { type Extent, extentOf, isWithin } from '../utils/extent'
import { labelOf, numberFormat } from '../utils/format'
import {
  type PlacedLabel,
  fittingCount,
  keptIndexes,
  labelsFit,
} from '../utils/label-fit'
import { paletteSlots } from '../utils/palette'
import { sameItems } from '../utils/same-items'
import {
  type AxisScale,
  type CategoryLayout,
  type Tick,
  categoryScale,
  nearestIndex,
  numberScale,
  sameScale,
} from '../utils/scale'
import { type Span, stackSpans } from '../utils/stack'
import {
  type LinearTicks,
  type ValueAxis,
  exactTicks,
  givenEnds,
  isFixed,
  valueTicks,
} from '../utils/ticks'
import { zeroAlignedTicks } from '../utils/zero-aligned-ticks'
import {
  type ActiveDatum,
  DEFAULT_TICK_COUNT,
  LABEL_GAP,
  type MiraCartesianContext,
} from './cartesian-context'
import { MiraXAxis } from './x-axis'
import { MiraYAxis, type YAxisPosition } from './y-axis'

const DEFAULT_MARGIN: ChartMargin = { top: 10, right: 20, bottom: 10, left: 10 }

/**
 * What every chart with an x and a y axis has, whatever its series, along
 * with what every chart has (`MiraChart`): the plot area its margin, its axes
 * and its legend leave, a y scale on each side that fits the values of the
 * visible series measured on it, stacked where they share a `stackId`, or runs
 * between the ends its y axis is given, with zero at the same height on both
 * sides, an x scale that places the data, a label for each datum, and the
 * datum under the pointer. A kind of chart only says how its data are laid
 * out along x: a point per datum in a line chart and an area chart, and a
 * band per datum in a bar chart, which can lay them down y instead, and place
 * their values along x.
 *
 * Parts of your own, a layer (`MiraChartLayer`) that draws in the svg or a
 * component that shows something in HTML over it, inject
 * `MiraCartesianContext`. A chart isn't provided as `MiraCartesianChart`:
 * neither `inject()` nor a query such as `viewChild()` finds one by it, so
 * query a chart by its own class, `MiraLineChart`, `MiraAreaChart` or
 * `MiraBarChart`.
 *
 * Its colors are CSS custom properties, to set anywhere above the chart:
 *
 * - `--mira-axis-color`: the axes' lines and labels;
 * - `--mira-grid-color`: the grid, and the tooltip's border unless it has one
 *   of its own;
 * - `--mira-cursor-color`: the cursor at the datum under the pointer, a line
 *   or, in a chart with bands, a band in the same color at 25% opacity;
 * - `--mira-background`: what's behind the chart, for the ring around a dot
 *   under the pointer, and the tooltip's box unless it has one of its own.
 *   `Canvas` by default, the browser's own background for the scheme: set it
 *   wherever what's behind the chart has another color, a card or the page
 *   itself;
 * - `--mira-palette-color-1` to `--mira-palette-color-8`: the colors of the
 *   series without one of their own, in the order they're written. A series
 *   keeps its color while it's in the chart, hidden too, and one that's
 *   removed leaves its color to the next one that comes. Past the eighth, a
 *   series takes `--mira-palette-color-9` and on where they're set, and the
 *   colors from the first again where they aren't.
 *
 * Unset, they suit the `color-scheme` the chart is in: light by default, dark
 * under `color-scheme: dark`, and the system's under `light dark`. A series'
 * own color, a line's or an area's `stroke` and a bar's `fill`, goes before
 * the palette, and takes no color from it; an area's `fill` only paints its
 * area.
 */
@Directive()
export abstract class MiraCartesianChart
  extends MiraChart
  implements MiraCartesianContext
{
  // The members here that implement `MiraCartesianContext` carry no docs of
  // their own: theirs are on the context, and an IDE shows them here too.
  // Those it takes from `MiraChart`, `data`, `size`, `pointer` and
  // `animationProgress`, have the base's.
  readonly plot = computed<PlotArea>(() => {
    const { width, height } = this.size()
    const margin = this.marginWithLegend(DEFAULT_MARGIN)
    const left = margin.left + this.#yAxisRoom(this.leftYAxis())
    const right = margin.right + this.#yAxisRoom(this.rightYAxis())
    const bottom = margin.bottom + (this.xAxis()?.height() ?? 0)

    return {
      left,
      top: margin.top,
      width: Math.max(0, width - left - right),
      height: Math.max(0, height - margin.top - bottom),
    }
  })

  // A scale worked out again with nothing changed is the one there is: the
  // axes measure their labels again as they change size, and a new scale
  // would start the series' move anew.
  readonly yScale = computed<AxisScale>(
    () => (this.horizontal() ? this.#categoryScale() : this.#yScaleOn('left')),
    { equal: sameScale },
  )

  readonly rightYScale = computed<AxisScale>(
    () => (this.horizontal() ? this.yScale() : this.#yScaleOn('right')),
    { equal: sameScale },
  )

  readonly xScale = computed<AxisScale>(
    () => {
      const { left, width } = this.plot()
      const range: Extent = [left, left + width]

      if (this.horizontal()) {
        const values = this.#xValueAxis()
        const { domain, ticks } = this.#fittingRoundTicks(
          values.count,
          (count) => valueTicks({ ...values, count }),
          range,
        )

        return numberScale(domain, range, ticks)
      }

      const axis = this.#numberAxis()

      if (axis === null) return this.#categoryScale()

      if (this.categoryLayout === 'bands') {
        throw new Error(
          'A chart with a band per datum, such as <mira-bar-chart>, lays its data out by category: give its <mira-x-axis> no type="number".',
        )
      }

      const given = axis.ticks()

      if (given !== undefined) {
        const domain = this.#xDomain()

        return numberScale(
          domain,
          range,
          this.#fittingGivenTicks(given, domain, range),
        )
      }

      const { domain, ticks } = this.#fittingRoundTicks(
        axis.tickCount(),
        (count) => this.#xExactAt(count),
        range,
      )

      return numberScale(domain, range, ticks)
    },
    { equal: sameScale },
  )

  // The same places in a new list are the same: new ticks, or a new list of
  // the same ticks, leave the series where they are, and a move runs on.
  readonly positions = computed<ReadonlyArray<number | null>>(
    () => {
      const scale = this.dataScale()

      return scale.type === 'category'
        ? this.data().map((_, index) => scale(index))
        : this.#xValues().map((value) => (value === null ? null : scale(value)))
    },
    { equal: sameItems },
  )

  readonly labels = computed<readonly string[]>(() => {
    const format = this.#labelFormat()

    return this.#numberAxis() === null
      ? this.categories().map((category) => labelOf(category, format))
      : this.#xValues().map((value) =>
          labelOf(value, format ?? this.#numberFormat),
        )
  })

  /** @internal */
  readonly categories = computed<readonly unknown[]>(() => {
    const axis = this.horizontal() ? this.#labellingYAxis() : this.xAxis()
    const key = axis?.dataKey()

    return this.data().map((datum, index) =>
      key === undefined ? index : valueAt(datum, key),
    )
  })

  /** @internal */
  readonly valueFormats = computed<
    Readonly<Record<YAxisPosition, (value: number) => string>>
  >(() => ({
    left: this.#valueFormatOn('left'),
    right: this.#valueFormatOn('right'),
  }))

  readonly activeIndex = computed(() => {
    const pointer = this.pointer()

    if (!pointer) return null

    const { left, top, width, height } = this.plot()
    const onPlot =
      pointer.x >= left &&
      pointer.x <= left + width &&
      pointer.y >= top &&
      pointer.y <= top + height

    if (!onPlot) return null

    return nearestIndex(
      this.#findablePositions(),
      this.horizontal() ? pointer.y : pointer.x,
    )
  })

  readonly active = computed<ActiveDatum | null>(() => {
    const index = this.activeIndex()

    return index === null
      ? null
      : {
          index,
          datum: this.data()[index],
          // The pointer finds only data with a position.
          position: this.positions()[index]!,
          label: this.labels()[index],
        }
  })

  readonly series = contentChildren(MiraSeries)

  // The scales of the values fit their values, the bars share their bands,
  // and the tooltip shows them.
  readonly visibleSeries = computed<readonly MiraSeries[]>(() =>
    this.series().filter((series) => !series.hidden()),
  )

  // Worked out once for every visible series, stacked or not, each side's
  // apart, so that a stack takes in no series of the other side: the scales
  // of the values fit them, and each series draws its own. The map goes in the
  // order the series are written, both sides together.
  readonly spans = computed<
    ReadonlyMap<MiraSeries, ReadonlyArray<Span | null>>
  >(() => {
    const sides: readonly YAxisPosition[] = ['left', 'right']
    const bySide = new Map(
      sides.flatMap((side) => {
        const series = this.visibleSeries().filter(
          (item) => item.yAxis() === side,
        )
        const spans = stackSpans(
          this.data(),
          series.map((item) => ({
            dataKey: item.dataKey(),
            stackId: item.stackId(),
          })),
        )

        return series.map((item, index) => [item, spans[index]] as const)
      }),
    )

    return new Map(
      this.visibleSeries().map((series) => [series, bySide.get(series)!]),
    )
  })

  // Each series' slot, as the color the theme or the app gives it.
  readonly palette = computed<ReadonlyMap<MiraSeries, string>>(() =>
    paletteColors(this.#paletteSlots()),
  )

  /**
   * What a legend lists for the chart: each series, hidden ones too, in the
   * order they're written, and what hides it or shows it again.
   *
   * @internal
   */
  readonly legendEntries = computed<readonly LegendEntry[]>(() =>
    this.series().flatMap((series) => {
      const name = nameOf(series)

      if (name === null) return []

      const item: LegendItem = {
        name,
        color: series.color(),
        icon: series.legendIcon,
        hidden: series.hidden(),
      }
      const toggle = (): void => series.hidden.update((hidden) => !hidden)

      return { key: series, item, toggle }
    }),
  )

  /**
   * How the kind of chart lays its data out, along x, or down y in a
   * horizontal chart: a point per datum, as a line chart does, or a band per
   * datum, as a bar chart does.
   */
  protected abstract readonly categoryLayout: CategoryLayout

  /**
   * Whether the kind of chart lays its data out down y, the first datum at
   * the top, and places their values along x: a bar chart does with
   * `horizontal`. Every other kind lays them out along x.
   */
  protected readonly horizontal: Signal<boolean> = signal(false).asReadonly()

  /**
   * The scale that lays the data out: the x scale, or in a horizontal chart,
   * the y scale.
   */
  protected readonly dataScale = computed<AxisScale>(() =>
    this.horizontal() ? this.yScale() : this.xScale(),
  )

  /** The chart's axes, if it has them: the plot leaves room for them. */
  protected readonly xAxes = contentChildren(MiraXAxis, { descendants: false })
  protected readonly yAxes = contentChildren(MiraYAxis, { descendants: false })

  // The x axis, and the y axis on each side: the plot leaves their room, and
  // their scales take their ticks. A second one would be drawn over the
  // first and count for nothing, so it throws.
  protected readonly xAxis = computed(() => {
    const axes = this.xAxes()

    if (axes.length > 1) {
      throw new Error(`A chart takes one <mira-x-axis>: it has ${axes.length}.`)
    }

    return axes.at(0)
  })

  protected readonly leftYAxis = computed(() => this.#yAxisOn('left'))
  protected readonly rightYAxis = computed(() => this.#yAxisOn('right'))

  /** What the chart draws: its layers, less the hidden series. */
  protected override readonly drawnLayers = computed<readonly MiraChartLayer[]>(
    () =>
      this.layers().filter(
        (layer) => !(layer instanceof MiraSeries && layer.hidden()),
      ),
  )

  // The move the series make to where the chart's latest values put them. A new
  // one starts whenever the spans, the positions of the data, a y scale, the x
  // scale in a horizontal chart, or the size change: what each series works its
  // points out from, so the series all start it as their points change. Only a
  // change of the spans, the values and the series drawn, takes time, at the
  // size the chart had. Anything else puts the series straight in place, along
  // with the axes: the first render, another size, the chart turned, laying its
  // data out the other way, along with new values too, and the chart laid out
  // again, as its legend takes its room after the first render, or a margin, an
  // axis' ends or its ticks change; and on the server, where nothing plays. How
  // long a move takes is read as it plays.
  protected readonly move: Signal<ChartMove> = linkedSignal({
    source: () => ({
      spans: this.spans(),
      positions: this.positions(),
      yScale: this.yScale(),
      rightYScale: this.rightYScale(),
      // The scale of the values in a horizontal chart. Elsewhere the
      // positions follow the x scale, and keep the series where they are
      // as new ticks come with the same places.
      xScale: this.horizontal() ? this.xScale() : null,
      size: this.size(),
      horizontal: this.horizontal(),
    }),
    computation: (source, previous): ChartMove => ({
      timed:
        this.canAnimate(previous) &&
        previous.source.spans !== source.spans &&
        previous.source.size === source.size &&
        previous.source.horizontal === source.horizontal,
    }),
  })

  // The palette's slot of each series without a color of its own, hidden
  // ones too. It goes on from the slots the chart last drew, so each series
  // keeps its own while it's in the chart, and a read in the middle of a
  // change leaves nothing behind: a legend written before a series reads the
  // colors before the series' own color is bound. Read untracked: drawing the
  // slots doesn't change them.
  readonly #paletteSlots = computed(() =>
    paletteSlots(
      this.series().filter((series) => !series.ownColor()),
      untracked(this.#drawnSlots),
    ),
  )

  // The slots as the chart last drew them.
  readonly #drawnSlots = signal<ReadonlyMap<MiraSeries, number>>(new Map())

  // A value as text where no format of the app's writes it: a series' in the
  // tooltip, or a datum's label along a number axis. A number in the app's
  // locale.
  readonly #numberFormat = numberFormat(inject(LOCALE_ID))

  // The x axis where it lays the data out by their numbers; null where it
  // lays them out by category, or marks their values, in a horizontal chart.
  readonly #numberAxis = computed<MiraXAxis | null>(() => {
    const axis = this.xAxis()

    return axis?.type() === 'number' && !this.horizontal() ? axis : null
  })

  // The y axis that labels the data in a horizontal chart, where either can:
  // the one with a `dataKey`, the left one if both have it or neither does, or
  // the only one there is.
  readonly #labellingYAxis = computed(() => {
    const left = this.leftYAxis()
    const right = this.rightYAxis()
    const withKey = [left, right].find((axis) => axis?.dataKey() !== undefined)

    return withKey ?? left ?? right
  })

  // What writes the data's labels, if the app does: the x axis' `labelFormat`,
  // or else its `tickFormat`, or in a horizontal chart, the `tickFormat` of the
  // y axis that labels them.
  readonly #labelFormat = computed(() =>
    this.horizontal()
      ? this.#labellingYAxis()?.tickFormat()
      : (this.xAxis()?.labelFormat() ?? this.xAxis()?.tickFormat()),
  )

  // Each datum's value along a number axis: the number or the date under the
  // axis' `dataKey`, or without one, the datum's index; null where it has
  // none.
  readonly #xValues = computed<ReadonlyArray<number | null>>(() => {
    const key = this.xAxis()?.dataKey()

    return this.data().map((datum, index) =>
      key === undefined ? index : numberOrTimeAt(datum, key),
    )
  })

  // From the data's lowest value along a number axis to their highest,
  // exactly; null with none.
  readonly #xExtent = computed<Extent | null>(() =>
    extentOf(
      this.#xValues().filter((value): value is number => value !== null),
    ),
  )

  // The ends of a number axis, the data's own or those it's given, exactly:
  // the same whatever round ticks go between them, so any count gives them.
  readonly #xDomain = computed<Extent>(
    () => this.#xExactAt(DEFAULT_TICK_COUNT).domain,
  )

  // Whether each datum is on the x axis: on a number axis, with a value
  // between its ends, which can be given inside the data's own. The others
  // aren't drawn, the pointer doesn't find them, and the y axes don't fit
  // them. On categories, each datum is a place on the axis.
  readonly #onXAxis = computed<readonly boolean[]>(() => {
    if (this.#numberAxis() === null) return this.data().map(() => true)

    const domain = this.#xDomain()

    return this.#xValues().map(
      (value) => value !== null && isWithin(domain, value),
    )
  })

  // The data's places by category: their points or their bands across the
  // plot, or in a horizontal chart, down it from its top. A tick at each
  // datum, or where the labels of the axis that lays them out would run into
  // each other, at every second, third… from the first, as many as have room
  // beside one another, or one above another down a horizontal chart.
  readonly #categoryScale = computed<AxisScale>(() => {
    const { left, top, width, height } = this.plot()
    const range: Extent = this.horizontal()
      ? [top, top + height]
      : [left, left + width]
    const count = this.data().length
    const sizes = this.#categoryLabelSizes()
    const labels = categoryScale(count, range, this.categoryLayout).ticks.map(
      ({ value, offset }) => ({ offset, size: sizes[value] ?? 0 }),
    )

    return categoryScale(
      count,
      range,
      this.categoryLayout,
      keptIndexes(labels, LABEL_GAP),
    )
  })

  // How far each datum's label reaches along the axes that lay the data out
  // by category, the x axis, or down a horizontal chart, the y axes: the
  // furthest any of them takes it, as the axis measures it. None without such
  // an axis.
  readonly #categoryLabelSizes = computed<readonly number[]>(() => {
    const axes: ReadonlyArray<MiraXAxis | MiraYAxis | undefined> =
      this.horizontal() ? [this.leftYAxis(), this.rightYAxis()] : [this.xAxis()]
    const sizes = axes.flatMap((axis) =>
      axis === undefined ? [] : [axis.categoryLabelSizes()],
    )

    return this.data().map((_, index) =>
      Math.max(0, ...sizes.map((each) => each[index])),
    )
  })

  // In a horizontal chart, what the values' scale along x is laid out by: the
  // values, about as many round ticks as the x axis' tickCount asks for, and
  // the ends it's given, by the rules of a y axis with nothing on the other
  // side. Every series lies across, measured on that one scale: one that
  // can't, as a line, or one measured on the right throws, hidden too, or it
  // would throw only once it's shown.
  readonly #xValueAxis = computed<ValueAxis>(() => {
    if (this.series().some((series) => !series.liesAcross)) {
      throw new Error(
        'A horizontal <mira-bar-chart> takes series that lie across, such as <mira-bar>: a line or an area lays its data out along x.',
      )
    }

    if (this.series().some((series) => series.yAxis() === 'right')) {
      throw new Error(
        'A horizontal <mira-bar-chart> measures every series along x, on one scale: give its series no yAxis="right".',
      )
    }

    return {
      ...givenEnds(this.xAxis()?.min(), this.xAxis()?.max()),
      extent: this.#valueExtentOn('left'),
      count: this.xAxis()?.tickCount() ?? DEFAULT_TICK_COUNT,
      includeZero: true,
    }
  })

  // Where the pointer finds each datum, along x or down y: at its position,
  // and on a number axis only between the axis' ends, and where a visible
  // series has a value at it, as a datum measured for another series has
  // nothing to show. On categories each datum is a place on the axis, shown
  // with a value or not.
  readonly #findablePositions = computed<ReadonlyArray<number | null>>(() => {
    const positions = this.positions()

    if (this.#numberAxis() === null) return positions

    const onXAxis = this.#onXAxis()
    const spans = [...this.spans().values()]

    return positions.map((position, index) =>
      onXAxis[index] &&
      spans.some((seriesSpans) => (seriesSpans[index]?.value ?? null) !== null)
        ? position
        : null,
    )
  })

  // The sides the series are measured on, hidden ones too.
  readonly #measuredSides = computed<ReadonlySet<YAxisPosition>>(
    () => new Set(this.series().map((series) => series.yAxis())),
  )

  // Each side's round ticks, and its values rounded out to them, or the ends
  // its axis is given. With series on both sides, hidden or shown, zero is at
  // the same height on both, where it can be. A side with no series repeats the
  // other one: a right axis with none of its own marks the left scale, unless
  // it's given both of its ends, as for the same values in another unit. The
  // zero of the values stays where it is beside such an axis.
  readonly #yNice = computed<Record<YAxisPosition, LinearTicks>>(() => {
    const sides = this.#measuredSides()
    const left = this.#valueAxisOn('left')
    const right = this.#valueAxisOn('right')

    if (sides.size === 2) return zeroAlignedTicks(left, right)

    const measured = sides.has('right') ? right : left
    const ticksOf = (axis: ValueAxis): LinearTicks =>
      valueTicks(isFixed(axis) ? axis : measured)

    return { left: ticksOf(left), right: ticksOf(right) }
  })

  /** @internal */
  constructor() {
    super()

    // Once drawn, the slots are what the next change goes on from. In the
    // browser only, as every hook after a render: on the server, the series
    // take the slots in the order they're written, as on a first render.
    afterRenderEffect(() => this.#drawnSlots.set(this.#paletteSlots()))
  }

  // The ends of a number axis, the data's own or those it's given, and about
  // `count` round ticks between them.
  #xExactAt(count: number): LinearTicks {
    return exactTicks(
      this.#xExtent(),
      count,
      givenEnds(this.xAxis()?.min(), this.xAxis()?.max()),
    )
  }

  // Round ticks along x, as `ticksAt` gives them for a count: the most, up to
  // `count`, whose labels on the x axis have room beside one another, placed
  // across `range` with the domain they come with.
  #fittingRoundTicks(
    count: number,
    ticksAt: (count: number) => LinearTicks,
    range: Extent,
  ): LinearTicks {
    const fits = (asked: number): boolean => {
      const { domain, ticks } = ticksAt(asked)

      return labelsFit(
        this.#placedXLabels(numberScale(domain, range, ticks).ticks),
        LABEL_GAP,
      )
    }

    return ticksAt(fittingCount(count, fits))
  }

  // The ticks the x axis is given within the domain, in order along it, every
  // second, third… from the lowest where their labels would run into each
  // other. A tick that's no number, as an invalid date, is no tick.
  #fittingGivenTicks(
    given: readonly number[],
    domain: Extent,
    range: Extent,
  ): number[] {
    const { ticks } = numberScale(
      domain,
      range,
      given.filter(Number.isFinite).sort((a, b) => a - b),
    )

    return keptIndexes(this.#placedXLabels(ticks), LABEL_GAP).map(
      (index) => ticks[index].value,
    )
  }

  // The x axis' labels of number ticks, placed at the ticks, as wide as it
  // writes them; of no size without the axis.
  #placedXLabels(ticks: readonly Tick[]): PlacedLabel[] {
    const widths = this.xAxis()?.numberLabelWidths(ticks) ?? []

    return ticks.map(({ offset }, index) => ({
      offset,
      size: widths[index] ?? 0,
    }))
  }

  // The room a y axis takes beside the plot: as it marks values, or in a
  // horizontal chart, as it labels the data. The chart picks, as it knows
  // which way it lays its data out: the axis can't tell by its own scale,
  // which is laid out on the plot this room makes.
  #yAxisRoom(axis: MiraYAxis | undefined): number {
    if (axis === undefined) return 0

    return this.horizontal() ? axis.labelRoom() : axis.valueRoom()
  }

  // The y axis on a side, if there's one.
  #yAxisOn(side: YAxisPosition): MiraYAxis | undefined {
    const axes = this.yAxes().filter((axis) => axis.position() === side)

    if (axes.length > 1) {
      throw new Error(
        `A chart takes one <mira-y-axis> on the left, and one with position="right" on the right: it has ${axes.length} on the ${side}.`,
      )
    }

    return axes.at(0)
  }

  // The y axis that marks the values of a side: the side's own, or without
  // one, the other side's while no series is measured over there. It repeats
  // this side then, so a lone axis' ends and its format hold whichever side it
  // marks.
  #axisMarking(side: YAxisPosition): MiraYAxis | undefined {
    const opposite = side === 'left' ? 'right' : 'left'
    const own = this.#yAxisOn(side)

    if (own !== undefined || this.#measuredSides().has(opposite)) return own

    return this.#yAxisOn(opposite)
  }

  // What writes the values of a side as text: the axis that marks them, or
  // without a format of its own, the app's locale. In a horizontal chart,
  // that's the x axis.
  #valueFormatOn(side: YAxisPosition): (value: number) => string {
    const axis = this.horizontal() ? this.xAxis() : this.#axisMarking(side)

    return axis?.tickFormat() ?? this.#numberFormat
  }

  // What the y scale of a side is laid out by: the values measured on it, and
  // what the axis that marks it asks for. A side with no axis to mark it still
  // takes the tickCount of the only one there is, but not its ends, which are
  // for values of another measure.
  #valueAxisOn(side: YAxisPosition): ValueAxis {
    const marking = this.#axisMarking(side)
    const counting = marking ?? this.leftYAxis() ?? this.rightYAxis()

    return {
      ...givenEnds(marking?.min(), marking?.max()),
      extent: this.#valueExtentOn(side),
      count: counting?.tickCount() ?? DEFAULT_TICK_COUNT,
      includeZero: marking?.includeZero() ?? true,
    }
  }

  // The y scale of a side: its round ticks, from the bottom of the plot to
  // its top.
  #yScaleOn(side: YAxisPosition): AxisScale {
    const { top, height } = this.plot()
    const { domain, ticks } = this.#yNice()[side]

    return numberScale(domain, [top + height, top], ticks)
  }

  // From the lowest end of the values of the visible series measured on a side
  // to their highest; null without any. At the data on the x axis, so that the
  // y axes fit what shows of them, or at all of them with no value on it: a
  // line can still run across, from one datum past the axis' ends to another.
  // Their starts can't reach further, but to zero, which the axis takes in
  // unless it's told not to: each is zero, or another end.
  #valueExtentOn(side: YAxisPosition): Extent | null {
    const onXAxis = this.#onXAxis()
    const measured = [...this.spans()]
      .filter(([series]) => series.yAxis() === side)
      .map(([, spans]) => spans)
    const shown = measured.map((spans) =>
      spans.filter((_, index) => onXAxis[index]),
    )

    return extentOf(endsOf(shown)) ?? extentOf(endsOf(measured))
  }
}

// Where the values of series end, from a list of spans for each. A series in a
// stack has a span without a value too, at a datum where it has none.
function endsOf(spans: ReadonlyArray<ReadonlyArray<Span | null>>): number[] {
  return spans
    .flat()
    .flatMap((span) => (span === null || span.value === null ? [] : [span.end]))
}

// What the series is called, or null while it has no `dataKey` yet. Angular
// binds a series' inputs as it checks the block the series is written in,
// and a legend in a block it checks before reads the series first: such a
// series joins the list as soon as its inputs are bound, in the same pass.
function nameOf(series: MiraSeries): string | null {
  try {
    return series.displayName()
  } catch {
    return null
  }
}
