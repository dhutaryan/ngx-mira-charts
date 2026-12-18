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
import { valueFormat } from '../utils/format'
import { paletteSlots } from '../utils/palette'
import {
  type AxisScale,
  type CategoryLayout,
  type Extent,
  type LinearTicks,
  categoryScale,
  nearestIndex,
  numberScale,
  ticksWithin,
  zeroAlignedTicks,
} from '../utils/scale'
import { type Span, stackSpans } from '../utils/stack'
import {
  type ActiveDatum,
  DEFAULT_TICK_COUNT,
  type MiraCartesianContext,
} from './cartesian-context'
import { MiraXAxis } from './x-axis'
import { MiraYAxis, type YAxisPosition } from './y-axis'

const DEFAULT_MARGIN: ChartMargin = { top: 10, right: 20, bottom: 10, left: 10 }

/**
 * What every chart with an x and a y axis has, whatever its series, along
 * with what every chart has (`MiraChart`): the plot area its margin, its axes
 * and its legend leave, a y scale on each side that fits the values of the
 * visible series measured on it, stacked where they share a `stackId`, with
 * zero at the same height on both, an x scale that places the data, a label
 * for each datum, and the datum under the pointer. A kind of chart only says
 * how its data are laid out along x: a point per datum in a line chart and an
 * area chart, and a band per datum in a bar chart, which can lay them down y
 * instead, and place their values along x.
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

  readonly yScale = computed<AxisScale>(() =>
    this.horizontal() ? this.#categoryScale() : this.#yScaleOn('left'),
  )

  readonly rightYScale = computed<AxisScale>(() =>
    this.horizontal() ? this.yScale() : this.#yScaleOn('right'),
  )

  readonly xScale = computed<AxisScale>(() => {
    const { left, width } = this.plot()
    const range: Extent = [left, left + width]

    if (this.horizontal()) {
      const { domain, ticks } = this.#xNice()

      return numberScale(domain, range, ticks)
    }

    const axis = this.xAxis()

    if (axis?.type() !== 'number') return this.#categoryScale()

    if (this.categoryLayout === 'bands') {
      throw new Error(
        'A chart with a band per datum, such as <mira-bar-chart>, lays its data out by category: give its <mira-x-axis> no type="number".',
      )
    }

    // Without a value, round ticks would only be ticks from 0 to 1.
    const extent = this.#xExtent()

    return numberScale(
      extent ?? [0, 1],
      range,
      axis.ticks() ?? (extent ? ticksWithin(extent, axis.tickCount()) : []),
    )
  })

  // The same places in a new list are the same: new ticks, or a new list of
  // the same ticks, leave the series where they are, and a move runs on.
  readonly positions = computed<ReadonlyArray<number | null>>(
    () => {
      const scale = this.dataScale()

      return scale.type === 'category'
        ? this.data().map((_, index) => scale(index))
        : this.#xValues().map((value) => (value === null ? null : scale(value)))
    },
    { equal: samePositions },
  )

  // The axis that lays the data out marks its ticks with them on categories,
  // and the tooltip titles its box with one.
  readonly labels = computed<readonly string[]>(() => {
    const axis = this.xAxis()

    if (!this.horizontal() && axis?.type() === 'number') {
      const format =
        axis.labelFormat() ?? axis.tickFormat() ?? this.#valueFormat

      return this.#xValues().map((value) =>
        value === null ? '' : format(value),
      )
    }

    // In a horizontal chart, the y axes lay the data out, and either can
    // label them: a right one alone, or a right one with a left one that
    // has no key.
    const key = this.horizontal()
      ? (this.leftYAxis()?.dataKey() ?? this.rightYAxis()?.dataKey())
      : axis?.dataKey()

    return this.data().map((datum, index) =>
      key === undefined ? String(index) : String(valueAt(datum, key) ?? ''),
    )
  })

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

  /** What the chart draws: its layers, with null in place of a hidden series. */
  protected override readonly drawnLayers = computed<
    ReadonlyArray<MiraChartLayer | null>
  >(() =>
    this.layers().map((layer) =>
      layer instanceof MiraSeries && layer.hidden() ? null : layer,
    ),
  )

  // The move the series make to where the chart's latest values put them. A
  // new one starts whenever the spans, the positions of the data, a y scale,
  // the x scale in a horizontal chart, or the size change: what each series works its points out from, so the series
  // all start it as their points change. Only a change of the spans, the
  // values and the series drawn, takes time, at the size the chart had.
  // Anything else puts the series straight in place, along with the axes: the
  // first render, another size, the chart turned, laying its data out the
  // other way, along with new values too, and the chart laid out again, as
  // its legend takes its room after the first render, or a margin or the
  // ticks change; and on the server, where nothing plays. How long a move takes is read as
  // it plays.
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

  // A datum's value along a number axis as a label, unless the axis writes
  // it: a number in the app's locale, as the tooltip writes a value.
  readonly #valueFormat = valueFormat(inject(LOCALE_ID))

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
  readonly #xExtent = computed<Extent | null>(() => {
    const values = this.#xValues().filter(
      (value): value is number => value !== null,
    )

    if (!values.length) return null

    return [
      values.reduce((min, value) => Math.min(min, value)),
      values.reduce((max, value) => Math.max(max, value)),
    ]
  })

  // The data's places by category: their points or their bands across the
  // plot, or in a horizontal chart, down it from its top.
  readonly #categoryScale = computed<AxisScale>(() => {
    const { left, top, width, height } = this.plot()
    const range: Extent = this.horizontal()
      ? [top, top + height]
      : [left, left + width]

    return categoryScale(this.data().length, range, this.categoryLayout)
  })

  // In a horizontal chart, the values' round ticks along x, by the x axis'
  // tickCount, and the values rounded out to them, by the rules of a y axis
  // with nothing on the other side. Every series lies across, measured on
  // that one scale: one that can't, as a line, or one measured on the right
  // throws, hidden too, or it would throw only once it's shown.
  readonly #xNice = computed<LinearTicks>(() => {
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

    const count = this.xAxis()?.tickCount() ?? DEFAULT_TICK_COUNT

    return zeroAlignedTicks(this.#valueExtentOn('left'), null, count, count)
      .left
  })

  // Where the pointer finds each datum, along x or down y: at its position,
  // and on a number axis only where a visible series has a value at it, as a
  // datum measured for another series has nothing to show. On categories
  // each datum is a place on the axis, shown with a value or not.
  readonly #findablePositions = computed<ReadonlyArray<number | null>>(() => {
    const positions = this.positions()

    if (this.dataScale().type === 'category') return positions

    const spans = [...this.spans().values()]

    return positions.map((position, index) =>
      spans.some((seriesSpans) => (seriesSpans[index]?.value ?? null) !== null)
        ? position
        : null,
    )
  })

  // Each side's round ticks, with zero at the same height on both, and its
  // values rounded out to them. A side that no series is measured on, hidden
  // or shown, takes the other side's: a right axis with no series of its own
  // repeats the left one. A side without an axis of its own takes the other
  // axis' tickCount, so a lone axis' count holds whichever side it marks.
  readonly #yNice = computed<Record<YAxisPosition, LinearTicks>>(() => {
    const sides = new Set(this.series().map((series) => series.yAxis()))
    const leftCount = this.leftYAxis()?.tickCount()
    const rightCount = this.rightYAxis()?.tickCount()
    const { left, right } = zeroAlignedTicks(
      this.#valueExtentOn('left'),
      this.#valueExtentOn('right'),
      leftCount ?? rightCount ?? DEFAULT_TICK_COUNT,
      rightCount ?? leftCount ?? DEFAULT_TICK_COUNT,
    )

    if (!sides.has('right')) return { left, right: left }

    if (!sides.has('left')) return { left: right, right }

    return { left, right }
  })

  /** @internal */
  constructor() {
    super()

    // Once drawn, the slots are what the next change goes on from. In the
    // browser only, as every hook after a render: on the server, the series
    // take the slots in the order they're written, as on a first render.
    afterRenderEffect(() => this.#drawnSlots.set(this.#paletteSlots()))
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

  // The y scale of a side: its round ticks, from the bottom of the plot to
  // its top.
  #yScaleOn(side: YAxisPosition): AxisScale {
    const { top, height } = this.plot()
    const { domain, ticks } = this.#yNice()[side]

    return numberScale(domain, [top + height, top], ticks)
  }

  // From the lowest end of the spans of the visible series measured on a
  // side to their highest, and zero; null where they have none, as none of
  // them has a value. Their starts can't reach further: each is zero, or
  // another end. A series in a stack has a span without a value only where it
  // has a value elsewhere, and that span rests on another end, or on zero.
  #valueExtentOn(side: YAxisPosition): Extent | null {
    const ends = [...this.spans()]
      .filter(([series]) => series.yAxis() === side)
      .flatMap(([, spans]) =>
        spans.flatMap((span) => (span === null ? [] : [span.end])),
      )

    if (!ends.length) return null

    return [
      ends.reduce((min, end) => Math.min(min, end), 0),
      ends.reduce((max, end) => Math.max(max, end), 0),
    ]
  }
}

// Whether two lists hold the same places, in the same order.
function samePositions(
  a: ReadonlyArray<number | null>,
  b: ReadonlyArray<number | null>,
): boolean {
  return a.length === b.length && a.every((position, i) => position === b[i])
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
