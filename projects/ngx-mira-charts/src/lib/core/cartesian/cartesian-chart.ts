import {
  DestroyRef,
  Directive,
  ElementRef,
  type Signal,
  afterNextRender,
  afterRenderEffect,
  computed,
  contentChild,
  contentChildren,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core'

import { MiraChartLayer } from '../chart-layer'
import { MiraSeries } from '../series'
import { CHART_THEME, paletteColor } from '../theme'
import type { ChartDatum, ChartMargin, ChartSize } from '../types'
import { valueAt } from '../utils/data'
import { paletteSlots } from '../utils/palette'
import type { Point } from '../utils/path'
import { linearScale, linearTicks, nearestIndex } from '../utils/scale'
import { type Span, stackSpans } from '../utils/stack'
import {
  type ActiveDatum,
  ChartLegend,
  DEFAULT_TICK_COUNT,
  type MiraCartesianContext,
  type PlotArea,
  type Tick,
} from './cartesian-context'
import { MiraXAxis } from './x-axis'
import { MiraYAxis } from './y-axis'

/**
 * The template of every chart with an x and a y axis: an svg with the
 * chart's layers in it, less the hidden series, in the order they're
 * written, each in an outlet of its own, and over them the chart's top
 * layer, what the same layers draw there, in the same order; and over the
 * svg, the chart's content itself, for what it shows in HTML, such as the
 * tooltip and the legend. A chart that takes it imports `LayerOutlet`.
 *
 * The top layer loops over the same layers, with an `@if` for each, not over
 * a list of the ones that draw there: a list like that, often one series, is
 * replaced whole when the series is swapped, which Angular warns of in dev
 * mode (NG0956).
 *
 * @internal
 */
export const CARTESIAN_CHART_TEMPLATE = `
  <div class="mira-chart">
    <svg
      #svg
      role="img"
      [attr.width]="size().width"
      [attr.height]="size().height"
      [attr.viewBox]="viewBox()"
      [attr.aria-label]="ariaLabel() ?? null"
    >
      @for (layer of drawnLayers(); track layer) {
        <svg:g [miraLayerOutlet]="layer.template()" />
      }
      @for (layer of drawnLayers(); track layer) {
        @if (layer.topLayerTemplate(); as template) {
          <svg:g [miraLayerOutlet]="template" />
        }
      }
    </svg>
    <div class="mira-chart-overlay">
      <ng-content />
    </div>
  </div>
`

/**
 * The styles of every chart with an x and a y axis, its theme among them.
 *
 * @internal
 */
export const CARTESIAN_CHART_STYLES = [
  CHART_THEME,
  `
    /* The svg and the content laid over it share a cell, which is as big as
       the svg, in a page that runs right to left as well: the content takes
       the svg's px, and the svg itself isn't positioned, so it isn't drawn
       over the positioned parts of the page around it. */
    .mira-chart {
      display: grid;
      width: fit-content;
    }

    .mira-chart > * {
      grid-area: 1 / 1;
    }

    svg {
      display: block;
    }

    /* Positioned, so its HTML can be placed in the svg's px, and clear for
       the pointer, which the svg tracks. Isolated, so what's stacked in it,
       the tooltip over the legend, stays stacked within the chart. */
    .mira-chart-overlay {
      position: relative;
      pointer-events: none;
      isolation: isolate;
    }
  `,
]

const DEFAULT_MARGIN: ChartMargin = { top: 10, right: 20, bottom: 10, left: 10 }

// The size a chart draws at where it can't take one from its container: on
// the server, in the browser's first frame, while it's hidden, and in a
// container that gives it no height or no width.
const FALLBACK_SIZE: ChartSize = { width: 600, height: 300 }

/**
 * What every chart with an x and a y axis has, whatever its series: data, a
 * size, a margin, the plot area they leave, a y scale that fits the values of
 * its visible series, stacked where they share a `stackId`, a label for each
 * datum, and the pointer and the datum under it. Nothing about a kind of
 * chart: a line chart and an area chart extend it with a point per datum
 * along x, and a bar chart with a band per datum.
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
@Directive({
  host: {
    '[style.display]': '"block"',
    // Fills its container's width, even where the container would center it,
    // as a flex column with `align-items: center` does.
    '[style.width]': 'width() === undefined ? "100%" : null',
    // Fills a container that has a height. In one without, the chart is as
    // tall as it draws itself.
    '[style.height]': 'height() === undefined ? "100%" : null',
    // Without a width, what it draws doesn't count toward its container's
    // width. If it did, the svg would hold a grid column or a flex item at the
    // svg's width, the chart would measure that width again, and never get
    // narrower. With a width, it counts, so a flex row of charts with a width
    // lays out by them.
    '[style.contain]': 'width() === undefined ? "inline-size" : null',
  },
})
export abstract class MiraCartesianChart implements MiraCartesianContext {
  /** The rows to plot, a `ChartDatum` each. */
  readonly data = input<readonly ChartDatum[]>([])
  /**
   * The width in px. Without it, the chart is as wide as its container, and
   * doesn't widen it: a container as wide as its content, such as an
   * inline-block or a dialog, needs a width of its own.
   */
  readonly width = input<number | undefined, unknown>(undefined, {
    transform: optionalNumber,
  })

  /**
   * The height in px. Without it, the chart is as tall as its container, or
   * 300px in a container without a height.
   */
  readonly height = input<number | undefined, unknown>(undefined, {
    transform: optionalNumber,
  })

  /**
   * Overrides some sides of the default margin: 10px, and 20px on the right.
   */
  readonly margin = input<Partial<ChartMargin>>({})
  /** What the chart shows, for screen readers. */
  readonly ariaLabel = input<string>()

  // The members that implement `MiraCartesianContext` carry no docs of their
  // own: theirs are on the context, and an IDE shows them here too.
  readonly size = computed<ChartSize>(
    () => {
      const measured = this.#measured()

      // A size of 0 means the chart is hidden, or its container gives it none:
      // it has no height, or it takes its width from its content. Drawing at 0
      // would keep the height at 0 once the chart shows, and hide a chart whose
      // container needs a width, rather than show it past the container.
      return {
        width: this.width() ?? (measured?.width || FALLBACK_SIZE.width),
        height: this.height() ?? (measured?.height || FALLBACK_SIZE.height),
      }
    },
    { equal: sameSize },
  )

  readonly plot = computed<PlotArea>(() => {
    const { width, height } = this.size()
    const margin = { ...DEFAULT_MARGIN, ...this.margin() }
    const legend = this.legend()

    // The legend takes its room at the edge it sits along, outside the margin.
    if (legend) margin[legend.position()] += legend.room()

    const left = margin.left + (this.yAxis()?.width() ?? 0)
    const bottom = margin.bottom + (this.xAxis()?.height() ?? 0)

    return {
      left,
      top: margin.top,
      width: Math.max(0, width - left - margin.right),
      height: Math.max(0, height - margin.top - bottom),
    }
  })

  readonly yScale = computed(() => {
    const { top, height } = this.plot()

    return linearScale(this.#yNice().domain, [top + height, top])
  })

  readonly yTicks = computed<readonly Tick[]>(() => {
    const scale = this.yScale()

    return this.#yNice().ticks.map((value) => ({ value, offset: scale(value) }))
  })

  // The x axis marks its ticks with them, and the tooltip titles its box with
  // one.
  readonly xLabels = computed<readonly string[]>(() => {
    const key = this.xAxis()?.dataKey()

    return this.data().map((datum, index) =>
      key === undefined ? String(index) : String(valueAt(datum, key) ?? ''),
    )
  })

  readonly pointer = computed(() => this.#pointer())

  readonly activeIndex = computed(() => {
    const pointer = this.#pointer()

    if (!pointer) return null

    const { left, top, width, height } = this.plot()
    const onPlot =
      pointer.x >= left &&
      pointer.x <= left + width &&
      pointer.y >= top &&
      pointer.y <= top + height

    if (!onPlot) return null

    return nearestIndex(this.xPositions(), pointer.x)
  })

  readonly active = computed<ActiveDatum | null>(() => {
    const index = this.activeIndex()

    return index === null
      ? null
      : {
          index,
          datum: this.data()[index],
          x: this.xPositions()[index],
          label: this.xLabels()[index],
        }
  })

  readonly series = contentChildren(MiraSeries)

  // The y axis fits their values, the bars share their bands, and the tooltip
  // shows them.
  readonly visibleSeries = computed<readonly MiraSeries[]>(() =>
    this.series().filter((series) => !series.hidden()),
  )

  // Worked out once for every visible series, stacked or not: the y axis
  // fits them, and each series draws its own.
  readonly spans = computed<
    ReadonlyMap<MiraSeries, ReadonlyArray<Span | null>>
  >(() => {
    const series = this.visibleSeries()
    const spans = stackSpans(
      this.data(),
      series.map((item) => ({
        dataKey: item.dataKey(),
        stackId: item.stackId(),
      })),
    )

    return new Map(series.map((item, index) => [item, spans[index]]))
  })

  // Each series' slot, as the color the theme or the app gives it.
  readonly palette = computed<ReadonlyMap<MiraSeries, string>>(
    () =>
      new Map(
        Array.from(this.#paletteSlots(), ([series, slot]) => [
          series,
          paletteColor(slot),
        ]),
      ),
  )

  // The kind of chart's call.
  abstract readonly xPositions: Signal<readonly number[]>

  /** The chart's layers, in the order they're written. */
  protected readonly layers = contentChildren(MiraChartLayer)

  /** What the chart draws: its layers, less the hidden series. */
  protected readonly drawnLayers = computed<readonly MiraChartLayer[]>(() =>
    this.layers().filter(
      (layer) => !(layer instanceof MiraSeries && layer.hidden()),
    ),
  )

  /** The chart's axes, if it has them: the plot leaves room for them. */
  protected readonly xAxis = contentChild(MiraXAxis, { descendants: false })
  protected readonly yAxis = contentChild(MiraYAxis, { descendants: false })
  /** The chart's legend, if it has one: the plot leaves room for it too. */
  protected readonly legend = contentChild(ChartLegend, { descendants: false })
  /** The chart's svg, where the pointer is tracked. */
  protected readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg')

  protected readonly viewBox = computed(() => {
    const { width, height } = this.size()

    return `0 0 ${width} ${height}`
  })

  // The size of the chart's element, as the browser last laid it out.
  readonly #measured = signal<ChartSize | null>(null, { equal: sameSize })
  // The pointer in the svg's own px, while it's over the svg.
  readonly #pointer = signal<Point | null>(null)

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

  // The ends of the visible series' spans, and zero, rounded out to round
  // ticks. Their starts can't reach further: each is zero, or another end.
  readonly #yNice = computed(() => {
    let min = 0
    let max = 0

    for (const spans of this.spans().values()) {
      for (const span of spans) {
        if (span === null) continue

        min = Math.min(min, span.end)
        max = Math.max(max, span.end)
      }
    }

    const count = this.yAxis()?.tickCount() ?? DEFAULT_TICK_COUNT

    return linearTicks([min, max], count)
  })

  /** @internal */
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    const destroyRef = inject(DestroyRef)

    // Once drawn, the slots are what the next change goes on from. In the
    // browser only, as every hook after a render: on the server, the series
    // take the slots in the order they're written, as on a first render.
    afterRenderEffect(() => this.#drawnSlots.set(this.#paletteSlots()))

    // In the browser only: on the server there's no layout to measure, and no
    // pointer.
    afterNextRender(() => {
      const svg = this.svg().nativeElement
      // The pointer's last place on the page: the svg can resize under a
      // pointer that stays put.
      let client: Point | null = null

      const observer = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect

        // Whole px, so a fraction of a px can't nudge the layout back and forth.
        this.#measured.set({
          width: Math.floor(width),
          height: Math.floor(height),
        })

        if (client) this.#pointer.set(this.#inSvg(client))
      })

      // Listened to outside the template, where every event would check the
      // chart again: here, a pointer moving about the same datum re-runs no
      // template, as the active index doesn't change.
      const listening = new AbortController()
      const options = { signal: listening.signal }
      const track = (event: PointerEvent): void => {
        client = { x: event.clientX, y: event.clientY }
        this.#pointer.set(this.#inSvg(client))
      }
      const leave = (): void => {
        client = null
        this.#pointer.set(null)
      }

      observer.observe(element)
      svg.addEventListener('pointermove', track, options)
      svg.addEventListener('pointerdown', track, options)
      svg.addEventListener('pointerleave', leave, options)

      destroyRef.onDestroy(() => {
        observer.disconnect()
        listening.abort()
      })
    })
  }

  // A point on the page, in the svg's own px, whatever scales the svg there.
  #inSvg(client: Point): Point | null {
    const matrix = this.svg().nativeElement.getScreenCTM()

    if (!matrix) return null

    const { x, y } = new DOMPoint(client.x, client.y).matrixTransform(
      matrix.inverse(),
    )

    return { x, y }
  }
}

function sameSize(a: ChartSize | null, b: ChartSize | null): boolean {
  return a?.width === b?.width && a?.height === b?.height
}

// Takes `width="640"` as well as `[width]="640"`, and no value at all. A value
// that isn't a number, like `width="auto"`, counts as none.
function optionalNumber(value: unknown): number | undefined {
  if (value == null || value === '') return undefined

  const number = numberAttribute(value)

  return Number.isNaN(number) ? undefined : number
}
