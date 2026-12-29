import { isPlatformBrowser } from '@angular/common'
import {
  DestroyRef,
  Directive,
  ElementRef,
  PLATFORM_ID,
  type Signal,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core'

import { MiraChartLayer } from './chart-layer'
import { injectPointer } from './inject-pointer'
import {
  ChartLegend,
  type LegendEntry,
  type LegendSource,
} from './legend-source'
import { CHART_THEME } from './theme'
import type { ChartDatum, ChartMargin, ChartSize } from './types'
import { millisecondsOf } from './utils/css-time'
import { optionalNumber } from './utils/input'
import { inSidewaysScroller } from './utils/sideways-scroller'
import { sameSize } from './utils/size'

/**
 * The template of every chart: an svg with the layers the chart draws in it,
 * in the order they're written, each in an outlet of its own, and over them the chart's top layer, what the same layers draw there,
 * in the same order; and over the svg, the chart's content itself, for what
 * it shows in HTML, such as the tooltip and the legend. A chart that takes it
 * imports `LayerOutlet`.
 *
 * The top layer loops over the same layers, with an `@if` for each, not over
 * a list of the ones that draw there: a list like that, often one series, is
 * replaced whole when the series is swapped, which Angular warns of in dev
 * mode (NG0956).
 *
 * @internal
 */
export const CHART_TEMPLATE = `
  <div class="mira-chart">
    <svg
      #svg
      role="img"
      [attr.width]="size().width"
      [attr.height]="size().height"
      [attr.viewBox]="viewBox()"
      [style.max-width]="fitsContainer() ? '100%' : null"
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
 * The styles of every chart, its theme among them.
 *
 * @internal
 */
export const CHART_STYLES = [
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

    /* A finger held on the chart, then moved along it, would select the axes'
       labels instead. A mouse still can. */
    @media (pointer: coarse) {
      svg {
        -webkit-user-select: none;
        user-select: none;
      }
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

/**
 * A move of what a chart draws to where its latest values put it: one that
 * takes the time the theme gives it, or one that puts it straight there.
 *
 * @internal
 */
export type ChartMove = { readonly timed: boolean }

// How what a chart draws speeds up and slows down as it moves: gently at
// both ends.
const EASING = 'ease-in-out'

// The size a chart draws at where it can't take one from its container: on
// the server, in the browser's first frame, while it's hidden, and in a
// container that gives it no height or no width.
const FALLBACK_SIZE: ChartSize = { width: 600, height: 300 }

/**
 * What every chart has, whatever it draws: data, a size, a margin, an svg
 * with the chart's layers in it, the chart's content in HTML over the svg,
 * the pointer over it, and the clock that moves what it draws to where its
 * latest values put it. A kind of chart extends it: a chart with an x and a
 * y axis (`MiraCartesianChart`) with its plot area, its scales and its
 * series, and a pie chart (`MiraPieChart`) with its pies.
 *
 * A chart isn't provided as `MiraChart`: neither `inject()` nor a query such
 * as `viewChild()` finds one by it, so query a chart by its own class, such
 * as `MiraLineChart` or `MiraPieChart`.
 */
@Directive({
  host: {
    '[style.display]': '"block"',
    // Fills its container's width, even where the container would center it,
    // as a flex column that centers its items does.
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
    // A finger dragged sideways moves along the chart, or scrolls what's
    // around it where that scrolls sideways. Up and down it scrolls the page,
    // and two fingers zoom it, as they do anywhere.
    '[style.touch-action]': 'takesDrags() ? "pan-y pinch-zoom" : null',
    // With `animated` off, what its parts animate in CSS, such as a line
    // drawing in, takes no time either.
    '[style.--_mira-animation-duration]': 'animated() ? null : "0s"',
  },
})
export abstract class MiraChart implements LegendSource {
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
   * Overrides some sides of the default margin: in a chart with an x and a y
   * axis, 10px, and 20px on the right; in a pie chart, 10px on every side.
   */
  readonly margin = input<Partial<ChartMargin>>({})
  /** What the chart shows, for screen readers. */
  readonly ariaLabel = input<string>()

  /**
   * Whether the chart animates what it draws: on by default. In a chart with
   * an x and a y axis, as a series comes in, on the first render, as it's
   * added or shown again, and as its first values come after none, a line
   * draws in along its path, an area opens from left to right and a bar grows
   * out of zero; and the series move to their new places as the data
   * changes, a series is shown or hidden, or a stack forms or parts. In a pie
   * chart, a pie sweeps in from 12 o'clock round as it comes in, on the first
   * render, as it's added, and as its first slices come after none; and the
   * slices move to their new angles as the data changes, and a name's close
   * up as it's hidden, or open out of nothing as it's shown again. They take `--mira-animation-duration`, a plain time such as
   * `300ms` or `0.3s`, 500ms unless it's set; `0s` stops them too, as for
   * every chart under an element that sets it. Turned off, it puts what the
   * chart draws where it goes at once, in the middle of a move too. Nothing
   * moves as the chart resizes or is laid out again, or for a reader who asks
   * for reduced motion.
   */
  readonly animated = input(true, { transform: booleanAttribute })

  /**
   * The size the chart draws at, in px: its `width` and `height`, or its
   * container's. A side the container doesn't give it, as on the server, in
   * the first frame, while it's hidden or in a container without a height, is
   * 600 wide or 300 tall.
   */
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
   * Where the pointer last moved over the svg, in its px, over its margins
   * too; null before it comes and once it's left. Where a finger lifts, or a
   * pen, it stays, until a tap outside the chart, or until the chart resizes;
   * a scroll or a pinch that starts on the chart puts it back where it was.
   * It's placed again when the chart resizes under a pointer that stays put,
   * but not when the chart moves under it, as when the page scrolls: then it
   * waits for the pointer to move.
   */
  readonly pointer = computed(() => this.#pointer())

  /**
   * How far what the chart draws is on its way to where its latest values
   * put it, eased, from 0 to 1: a chart's series, or its slices. 0 until the
   * first frame of a move, and 1 once it's done, between moves, and where
   * the chart puts what it draws straight in place. What starts a move is
   * the kind of chart's call, told on its context.
   */
  readonly animationProgress = computed(() => {
    const move = this.move()

    if (!move.timed) return 1

    const frame = this.#frame()

    return frame?.move === move ? frame.share : 0
  })

  /**
   * What a legend lists for the chart, hidden items too, in order: a series
   * each in a chart with an x and a y axis, a name each in a pie chart.
   *
   * @internal
   */
  abstract readonly legendEntries: Signal<readonly LegendEntry[]>

  /** The chart's layers, in the order they're written. */
  protected readonly layers = contentChildren(MiraChartLayer)

  /**
   * What the chart draws: its layers, but for any its kind leaves out, as a
   * chart with an x and a y axis leaves out its hidden series.
   */
  protected readonly drawnLayers: Signal<readonly MiraChartLayer[]> =
    this.layers

  /**
   * The move what the chart draws makes to where its latest values put it:
   * a new one each time they change, timed or not. The kind of chart's call.
   */
  protected abstract readonly move: Signal<ChartMove>

  /** The chart's legend, if it has one: the chart leaves room for it. */
  protected readonly legend = contentChild(ChartLegend, { descendants: false })

  /**
   * Whether a finger dragged sideways is the chart's: where nothing around it
   * scrolls that way. It isn't until that's known, nor on the server.
   */
  protected readonly takesDrags = computed(() => this.#takesDrags())

  /** The chart's svg, where the pointer is tracked. */
  protected readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg')

  /**
   * Whether the svg is held to its container's width: in a chart that takes
   * its width from it. Until the chart has measured its container, and for a
   * moment as that narrows, it draws wider, and the page would scroll sideways;
   * Safari then goes on scrolling it, with nothing there. A container with no
   * width to give, such as an inline-block, doesn't hold the svg, or nothing
   * would show.
   */
  protected readonly fitsContainer = computed(() => {
    const measured = this.#measured()
    // A hidden chart measures 0 by 0, and has a width once it shows.
    const hasNoWidth = measured?.width === 0 && measured.height > 0

    return this.width() === undefined && !hasNoWidth
  })

  protected readonly viewBox = computed(() => {
    const { width, height } = this.size()

    return `0 0 ${width} ${height}`
  })

  // The size of the chart's element, as the browser last laid it out.
  readonly #measured = signal<ChartSize | null>(null, { equal: sameSize })
  readonly #pointer = injectPointer(this.svg, this.size)
  readonly #takesDrags = signal(false)

  readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  readonly #browser = isPlatformBrowser(inject(PLATFORM_ID))

  // The share of a move the last frame drew, eased, and the move it's of;
  // none before the first frame of the first move.
  readonly #frame = signal<{
    readonly move: ChartMove
    readonly share: number
  } | null>(null)

  /** @internal */
  constructor() {
    const element = this.#element
    const destroyRef = inject(DestroyRef)

    // In the browser only: on the server there's no layout to measure.
    afterNextRender(() => {
      const observer = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect

        // Whole px, so a fraction of a px can't nudge the layout back and forth.
        this.#measured.set({
          width: Math.floor(width),
          height: Math.floor(height),
        })
      })
      const listening = new AbortController()
      const options = { signal: listening.signal }

      observer.observe(element)
      // For the next drag: as a finger comes down, the browser has settled
      // whose this one is. Capturing, so a part of the chart can't stop it.
      element.addEventListener('pointerdown', () => this.#lookAround(), {
        ...options,
        capture: true,
      })
      // As two fingers zoom the page, among other things.
      element.ownerDocument.defaultView?.visualViewport?.addEventListener(
        'resize',
        () => this.#lookAround(),
        options,
      )

      destroyRef.onDestroy(() => {
        observer.disconnect()
        listening.abort()
      })
    })

    // Once the chart is drawn at a new size, or its container has one: before
    // that, the svg can still be wider than the container.
    afterRenderEffect(() => {
      this.size()
      this.#measured()
      this.#lookAround()
    })

    // Plays each move that takes time, after the render, where the page can
    // be read: the theme's duration, then the browser's animation, on the
    // chart's element, which keeps its time and eases it, while each frame
    // hands the share done on to what moves. A spec can find it with
    // `getAnimations()`, and pause it.
    afterRenderEffect((onCleanup) => {
      const move = this.move()

      if (!move.timed) return

      const duration = this.#duration()

      // Done at once: Angular draws what moves in place again, before the
      // page is painted.
      if (duration === 0) {
        this.#frame.set({ move, share: 1 })

        return
      }

      const animation = element.animate(null, { duration, easing: EASING })
      let request = 0
      const step = (): void => {
        // Played to its end, or cancelled, as by a page that stops all of its
        // animations: either way, what moves goes where it takes it.
        const done =
          animation.playState === 'finished' || animation.playState === 'idle'
        // Past its end, as when paused there, a move has no progress left:
        // it's done.
        const share = done
          ? 1
          : (animation.effect?.getComputedTiming().progress ?? 1)

        this.#frame.set({ move, share })

        if (!done) request = requestAnimationFrame(step)
      }

      request = requestAnimationFrame(step)

      // A new move, or the chart gone, ends this one where it is.
      onCleanup(() => {
        cancelAnimationFrame(request)
        animation.cancel()
      })
    })
  }

  /**
   * The chart's margin, the sides it's given and `defaults` for the others,
   * and outside it, along the edge its legend sits at, the room the legend
   * takes.
   */
  protected marginWithLegend(defaults: ChartMargin): ChartMargin {
    const { top, right, bottom, left } = this.margin()
    const margin = {
      top: optionalNumber(top) ?? defaults.top,
      right: optionalNumber(right) ?? defaults.right,
      bottom: optionalNumber(bottom) ?? defaults.bottom,
      left: optionalNumber(left) ?? defaults.left,
    }
    const legend = this.legend()

    if (legend) margin[legend.position()] += legend.room()

    return margin
  }

  /**
   * Whether a move from `previous`, what the chart drew from before, can
   * take time: in the browser, while the chart is `animated`, and not on its
   * first render, with nothing before. Read in a move's computation, it
   * makes a new move as `animated` turns, which puts what the chart draws in
   * place, in the middle of a move too.
   */
  protected canAnimate<T>(previous: T | undefined): previous is T {
    return this.#browser && previous !== undefined && this.animated()
  }

  // Whose a finger's sideways drag is, by what's around the chart now.
  #lookAround(): void {
    this.#takesDrags.set(!inSidewaysScroller(this.#element))
  }

  // How long a move takes, in ms: the theme's `--_mira-animation-duration`,
  // which is 0s under reduced motion. None where the page can't animate, as
  // in a test's jsdom, which has no `animate()`.
  #duration(): number {
    if (typeof this.#element.animate !== 'function') return 0

    return millisecondsOf(
      getComputedStyle(this.#element).getPropertyValue(
        '--_mira-animation-duration',
      ),
    )
  }
}
