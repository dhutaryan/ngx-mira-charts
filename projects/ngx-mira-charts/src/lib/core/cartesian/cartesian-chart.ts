import {
  DestroyRef,
  Directive,
  ElementRef,
  type Signal,
  afterNextRender,
  computed,
  contentChild,
  contentChildren,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core'

import { MiraChartLayer } from '../chart-layer'
import { MiraSeries } from '../series'
import { CHART_THEME } from '../theme'
import type { ChartDatum, ChartMargin, ChartSize } from '../types'
import { extentOf, valueAt } from '../utils/data'
import type { Point } from '../utils/path'
import { linearScale, linearTicks, nearestIndex } from '../utils/scale'
import {
  type ActiveDatum,
  type CartesianContext,
  ChartLegend,
  DEFAULT_TICK_COUNT,
  type PlotArea,
  type Tick,
} from './cartesian-context'
import { MiraXAxis } from './x-axis'
import { MiraYAxis } from './y-axis'

/**
 * The template of every chart with an x and a y axis: an svg with the
 * chart's layers in it, less the hidden series, in the order they're
 * written, each in an outlet of its own; and over the svg, the chart's
 * content itself, for what it shows in HTML, such as the tooltip and the
 * legend. A chart that takes it imports `LayerOutlet`.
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
 * its visible series, a label for each datum, and the pointer and the datum
 * under it. Nothing about a kind of chart: a line chart extends it with a
 * point per datum along x, and a bar chart with a band per datum.
 *
 * Inject it in a layer of your own ({@link MiraChartLayer}) to draw where the
 * series are, or in a component of your own that shows something in HTML:
 * what isn't a layer in the chart's content is laid over the svg, in the
 * svg's px, and lets the pointer through to it, as `<mira-tooltip>` is.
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
 *   itself.
 *
 * Unset, they suit the `color-scheme` the chart is in: light by default, dark
 * under `color-scheme: dark`, and the system's under `light dark`. A line's
 * own color is its `stroke`, and a bar's its `fill`.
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
export abstract class MiraCartesianChart implements CartesianContext {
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

  /** The size the chart draws at, in px: its inputs, or its container's. */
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

  /**
   * Where the series are drawn: the chart less its margin, its axes and its
   * legend.
   */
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

  /** Maps a value to its y. */
  readonly yScale = computed(() => {
    const { top, height } = this.plot()

    return linearScale(this.#yNice().domain, [top + height, top])
  })

  /** Round values over the y scale, for the y axis and the grid to mark. */
  readonly yTicks = computed<readonly Tick[]>(() => {
    const scale = this.yScale()

    return this.#yNice().ticks.map((value) => ({ value, offset: scale(value) }))
  })

  /**
   * The label of each datum along x, in the order of the data: its value
   * under the x axis's `dataKey`, or its index without one. The x axis marks
   * its ticks with them, and the tooltip titles its box with one.
   */
  readonly xLabels = computed<readonly string[]>(() => {
    const key = this.xAxis()?.dataKey()

    return this.data().map((datum, index) =>
      key === undefined ? String(index) : String(valueAt(datum, key) ?? ''),
    )
  })

  /**
   * Where the pointer last moved over the svg, in the svg's px, or null once
   * it's left. It's placed again when the chart resizes under a pointer that
   * stays put, but not when the chart moves under it, as when the page
   * scrolls: then it waits for the pointer to move.
   */
  readonly pointer = computed(() => this.#pointer())

  /**
   * The index of the datum nearest the pointer along x, or null while the
   * pointer is off the plot. It follows the data and the size as they change
   * under a pointer that stays put.
   */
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

  /**
   * The datum under the pointer: its index, the row itself, its x and its
   * label; or null while the pointer is off the plot.
   */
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

  /** The series, of whatever kind, in the order they're written, hidden too. */
  readonly series = contentChildren(MiraSeries)

  /**
   * The series that aren't hidden, in the order they're written: the y axis
   * fits their values, and the tooltip shows them.
   */
  readonly visibleSeries = computed<readonly MiraSeries[]>(() =>
    this.series().filter((series) => !series.hidden()),
  )

  /** The x of each datum, in the order of the data: the kind of chart's call. */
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

  // The values of every visible series, and zero, rounded out to round ticks.
  readonly #yNice = computed(() => {
    const keys = this.visibleSeries().map((series) => series.dataKey())
    const [min, max] = extentOf(this.data(), keys) ?? [0, 0]
    const count = this.yAxis()?.tickCount() ?? DEFAULT_TICK_COUNT

    return linearTicks([Math.min(0, min), Math.max(0, max)], count)
  })

  /** @internal */
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    const destroyRef = inject(DestroyRef)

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
