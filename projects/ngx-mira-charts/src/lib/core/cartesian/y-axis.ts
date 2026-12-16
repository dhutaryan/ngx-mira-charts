import { isPlatformBrowser } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  LOCALE_ID,
  PLATFORM_ID,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core'

import { MiraChartLayer, MiraLayerContent } from '../chart-layer'
import { labelOf, labelTicks } from '../utils/format'
import { optionalNumber } from '../utils/input'
import { placeWithin } from '../utils/scale'
import {
  type TextStyle,
  cutToWidth,
  sameTextStyle,
  textStyleOf,
  textWidthIn,
} from '../utils/text'
import {
  AXIS_FONT_SIZE,
  DEFAULT_TICK_COUNT,
  LABEL_OFFSET,
  MiraCartesianContext,
  TICK_SIZE,
} from './cartesian-context'

/** The side of the plot a y axis runs along. */
export type YAxisPosition = 'left' | 'right'

// The room an axis of values takes beside the plot, in px, unless it's given
// a width.
const VALUE_ROOM = 60

// About how wide a character of a label is, as a share of the font's size,
// where nothing can measure it, as on the server: an average letter of a sans
// serif.
const CHARACTER_WIDTH = 0.6

/**
 * An axis beside the plot: left of it, by default, or right of it with
 * `position="right"`. It marks the y scale of its side, which fits the values
 * of the visible series measured on that side, and zero, rounded out to round
 * ticks: every series is measured on the left unless it says `yAxis="right"`.
 * With `min` and `max` it runs between ends of your own instead, and with
 * `includeZero` off, it leaves zero out. The ticks read as numbers in the app's
 * locale (`LOCALE_ID`), or as `tickFormat` writes them. A chart takes one y
 * axis on each side: a second one on a side throws.
 *
 * With series on both sides, zero is at the same height on both axes, and where
 * their own ticks wouldn't put it there, each tick on the right lines up with
 * one on the left. An axis that's given an end, or leaves zero out, keeps its
 * zero where that puts it, and the other one puts its own at the same height,
 * their ticks lining up there alone, unless there is no zero on the first one,
 * or no room for values on a side of it.
 *
 * On a side without values, as while its series are all hidden, an axis shows
 * only its line, unless its ends say how far it runs, and on a side whose
 * values are all zero, zero alone. On a side no series is measured on, it marks
 * the other side's scale, so a right axis with no series of its own repeats the
 * left one; given both ends, it runs between them, as for the same values in
 * another unit.
 *
 * In a horizontal bar chart, it labels the data instead, as the x axis does on
 * categories: a tick at the middle of each datum's band, labelled with its
 * value under the `dataKey` of the left y axis, or else the right one's, as it
 * is, or as `tickFormat` writes it. On the left, its line runs at zero, where
 * the bars grow from, and its ticks and labels stay beside the plot, clear of
 * values below zero; on the right, its line runs along the plot's right edge,
 * by its ticks. It takes as much room as its widest label, up to a third of the
 * chart's width, or its `width`: a label that doesn't fit is cut short with an
 * ellipsis, and shows whole as the pointer rests on it. Its `min`, `max`,
 * `includeZero` and `tickCount` count for nothing there.
 *
 * @example
 * ```html
 * <mira-y-axis min="0" max="60" />
 * <mira-y-axis position="right" [tickFormat]="euros" />
 * ```
 */
@Component({
  selector: 'mira-y-axis',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => MiraYAxis) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g #axis class="mira-y-axis">
        <svg:line
          [attr.x1]="baseline()"
          [attr.x2]="baseline()"
          [attr.y1]="chart.plot().top"
          [attr.y2]="chart.plot().top + chart.plot().height"
        />
        @for (tick of labelledTicks(); track tick.value) {
          <svg:g
            [attr.transform]="'translate(' + edge() + ',' + tick.offset + ')'"
          >
            @if (tick.whole; as whole) {
              <svg:title>{{ whole }}</svg:title>
            }
            <svg:line [attr.x2]="outward().tickEnd" />
            <svg:text
              #label
              dy="0.32em"
              [attr.x]="outward().labelStart"
              [attr.text-anchor]="outward().anchor"
            >
              {{ tick.label }}
            </svg:text>
          </svg:g>
        }
      </svg:g>
    </ng-template>
  `,
  styles: `
    .mira-y-axis {
      font-size: ${AXIS_FONT_SIZE}px;
    }

    line {
      stroke: var(--_mira-axis-color);
    }

    /* Left to right in a page that runs right to left too: the labels'
       anchors keep them outside the axis, as the axis keeps its side. */
    text {
      fill: var(--_mira-axis-color);
      direction: ltr;
    }
  `,
})
export class MiraYAxis extends MiraChartLayer {
  /**
   * The side of the plot the axis runs along: `'left'`, by default, or
   * `'right'`. It marks the y scale of the series measured on that side,
   * which each series picks with its `yAxis`.
   */
  readonly position = input<YAxisPosition>('left')

  /**
   * In a horizontal bar chart, where the data go down the y axes, the key of
   * each datum's category, its label: the left axis' key, or else the right
   * one's. Without one, the data's indexes. Where the y axes mark values, it
   * counts for nothing: the x axis' `dataKey` labels the data.
   */
  readonly dataKey = input<string>()

  /**
   * The room the axis takes beside the plot, left of it or right of it, in
   * px. Unset, 60 where it marks values; in a horizontal bar chart, where it
   * labels the data, as much as its widest label and its ticks take, up to a
   * third of the chart's width. There, a label that doesn't fit is cut short
   * with an ellipsis, given a width or not.
   */
  readonly width = input<number | undefined, unknown>(undefined, {
    transform: optionalNumber,
  })

  /**
   * The value the axis starts at, at the bottom of the plot, exactly: the
   * ticks stay on round values, so it has one only where it's round. Nothing
   * is drawn past it: a line or an area is cut there, a bar ends there, and a
   * value below it has no dot, while the tooltip still shows it. Unset, the
   * axis starts at the lowest of its values, or at zero below them, rounded
   * out to a tick. Given along with `max`, the axis runs between the two
   * whatever its values, and without any; the lower of the two is its start,
   * whichever way round they come, and the same value for both counts as none.
   * Where the axis leaves zero out, bars and areas start at the edge of the
   * plot instead: a bar's length then no longer compares with another's. In a
   * horizontal bar chart, where the axis labels the data, it counts for
   * nothing.
   */
  readonly min = input<number | undefined, unknown>(undefined, {
    transform: optionalNumber,
  })

  /**
   * The value the axis ends at, at the top of the plot, exactly, as `min` is
   * where it starts, with nothing drawn past it either. Unset, the axis ends
   * at the highest of its values, or at zero above them, rounded out to a tick.
   * In a horizontal bar chart, where the axis labels the data, it counts for
   * nothing.
   */
  readonly max = input<number | undefined, unknown>(undefined, {
    transform: optionalNumber,
  })

  /**
   * Whether the axis takes in zero, however far its values are from it. On by
   * default. Off, it fits the values alone, as for a room's temperature,
   * which would lie flat far above zero; an end that's given stays where it is
   * either way. In a horizontal bar chart, where the axis labels the data, it
   * counts for nothing.
   */
  readonly includeZero = input(true, { transform: booleanAttribute })

  /**
   * About how many ticks to show, 5 by default. The axis keeps its ticks 1, 2
   * or 5 times a power of ten apart, so it may show a few more or a few fewer.
   * Where the two y axes take the same steps, to put zero at the same height
   * on both, they show about as many as their two counts on average. A side
   * without a y axis of its own takes this one's count. In a horizontal bar
   * chart, where the axis labels the data, it counts for nothing.
   */
  readonly tickCount = input(DEFAULT_TICK_COUNT, {
    transform: numberAttribute,
  })

  /**
   * Writes the axis' values as text: `(value) => string`, each tick's as its
   * label, and in the tooltip, those of the series measured on it, unless a
   * series has a `valueFormat` of its own. The ticks are round, but a series'
   * value comes as it is in the data, 1234.5678 too: round it here. Unset, the
   * ticks read as numbers in the app's locale, with as many decimals as they
   * have: 2,000 but 0.5.
   *
   * In a horizontal bar chart, where the axis labels the data, it writes each
   * datum's category instead: its value under the `dataKey` as it is in the
   * data, a text or a `Date`, say, or without a `dataKey`, its index. A datum
   * without a value there has an empty label. The axis with the `dataKey`
   * writes the tooltip's title too. Unset, the categories read as they are.
   */
  // Whatever is under the dataKey: the app's own function says what it takes.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly tickFormat = input<(value: any) => string>()

  /**
   * The room the axis takes beside the plot where it marks values, in px:
   * its `width`, or 60.
   *
   * @internal
   */
  readonly valueRoom = computed(() => this.width() ?? VALUE_ROOM)

  /**
   * The room the axis takes beside the plot where it labels the data, in a
   * horizontal bar chart, in px: its `width`, or as much as its widest label
   * and its ticks take, up to a third of the chart's width.
   *
   * @internal
   */
  readonly labelRoom = computed(() => {
    const width = this.width()

    if (width !== undefined) return width

    return Math.min(
      Math.ceil(this.#widestLabel()) + LABEL_OFFSET,
      this.chart.size().width / 3,
    )
  })

  protected readonly chart = inject(MiraCartesianContext)

  // The axis as drawn, and its labels, in the order of its ticks: the page
  // styles them as it draws them.
  protected readonly axis = viewChild<ElementRef<SVGGElement>>('axis')
  protected readonly labelElements =
    viewChildren<ElementRef<SVGTextElement>>('label')

  // Where the ticks and labels stand: along the left edge of the plot, or its
  // right edge.
  protected readonly edge = computed(() => {
    const { left, width } = this.chart.plot()

    return this.position() === 'right' ? left + width : left
  })

  // Where the axis line runs: along its edge; in a horizontal chart, where
  // the axis on the left lays the data out, at zero, kept on the plot, where
  // the bars grow from. A right one there only repeats the labels, and its
  // line keeps to its edge, by its ticks.
  protected readonly baseline = computed(() =>
    this.#scale().type !== 'category' || this.position() === 'right'
      ? this.edge()
      : placeWithin(this.chart.xScale(), 0),
  )

  // Where a tick ends and its label starts, away from the plot: left of a
  // left axis' line, and right of a right one's.
  protected readonly outward = computed(() => {
    const direction = this.position() === 'right' ? 1 : -1

    return {
      tickEnd: direction * TICK_SIZE,
      labelStart: direction * LABEL_OFFSET,
      anchor: direction > 0 ? 'start' : 'end',
    }
  })

  // The ticks of its side's scale, labelled: the values, or in a horizontal
  // chart, the data's categories. There, a label that doesn't fit beside the
  // plot is cut short, and keeps its whole text, which the pointer shows on it.
  protected readonly labelledTicks = computed(() => {
    const { type, ticks } = this.#scale()

    if (type === 'number') {
      return labelTicks(ticks, this.tickFormat(), this.#locale).map((tick) => ({
        ...tick,
        whole: null,
      }))
    }

    const labels = this.#dataLabels()
    const room = this.labelRoom() - LABEL_OFFSET
    const measure = this.#textWidth()

    return ticks.map((tick) => {
      const whole = labels[tick.value]
      const label = cutToWidth(whole, room, measure)

      return { ...tick, label, whole: label === whole ? null : whole }
    })
  })

  readonly #locale = inject(LOCALE_ID)

  // How the axis draws its labels, as the browser last styled them; null
  // before it has, as on the server.
  readonly #labelStyle = signal<TextStyle | null>(null, {
    equal: sameTextStyle,
  })

  // How many times the labels have changed size on the page since the axis
  // came: in another style, or in the same one with a web font that arrived,
  // which makes the same text wider or narrower.
  readonly #restyles = signal(0)

  // Measures a label in px as the axis draws it, once the browser has styled
  // it, and again as the page restyles it. Until then, as on the server, and
  // where the page can't measure text, as a test's jsdom can't, by the number
  // of its characters.
  readonly #textWidth = computed<(text: string) => number>(() => {
    const style = this.#labelStyle()

    this.#restyles()

    return (
      (style === null ? null : textWidthIn(style)) ??
      ((text) => text.length * AXIS_FONT_SIZE * CHARACTER_WIDTH)
    )
  })

  // The labels of the data in a horizontal chart: the axis takes its room by
  // them, and draws them.
  readonly #dataLabels = computed(() => {
    const format = this.tickFormat()

    return this.chart.categories().map((category) => labelOf(category, format))
  })

  // How wide the widest of them is: measured again only as the labels or the
  // font change, not as the chart resizes.
  readonly #widestLabel = computed(() =>
    Math.max(0, ...this.#dataLabels().map(this.#textWidth())),
  )

  // The y scale of its side.
  readonly #scale = computed(() =>
    this.position() === 'right'
      ? this.chart.rightYScale()
      : this.chart.yScale(),
  )

  /** @internal */
  constructor() {
    super()

    // On the server, nothing styles the axis: its labels are estimated.
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return

    const destroyRef = inject(DestroyRef)

    // The axis takes its labels' style once the browser has drawn them, and
    // as other labels come, before the page is painted.
    afterRenderEffect({
      earlyRead: () => this.#styleOnPage(),
      write: (style) => this.#labelStyle.set(style()),
    })

    // And again whenever the labels change size on their own, as when a font
    // loads or the page's style changes: then the plot follows a frame later.
    afterNextRender(() => {
      const axis = this.axis()?.nativeElement

      if (!axis) return

      const observer = new ResizeObserver(() => {
        this.#labelStyle.set(this.#styleOnPage())
        this.#restyles.update((count) => count + 1)
      })

      observer.observe(axis)
      destroyRef.onDestroy(() => observer.disconnect())
    })
  }

  // How the page draws the axis' labels: as it draws the first one, which
  // takes the rules the page gives text too, or the axis itself without one.
  #styleOnPage(): TextStyle | null {
    const element =
      this.labelElements().at(0)?.nativeElement ?? this.axis()?.nativeElement

    return element ? textStyleOf(element) : null
  }
}
