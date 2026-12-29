import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  LOCALE_ID,
  computed,
  forwardRef,
  inject,
  input,
  numberAttribute,
  viewChild,
  viewChildren,
} from '@angular/core'

import { MiraChartLayer, MiraLayerContent } from '../chart-layer'
import { holdsZero } from '../utils/extent'
import { labelOf, labelTicks } from '../utils/format'
import {
  type NumberOrDate,
  optionalNumber,
  optionalNumberOrTime,
} from '../utils/input'
import { type AxisScale, type Tick, placeWithin } from '../utils/scale'
import {
  AXIS_FONT_SIZE,
  DEFAULT_TICK_COUNT,
  LABEL_OFFSET,
  MiraCartesianContext,
  TICK_SIZE,
} from './cartesian-context'
import { injectLabelSize } from './inject-label-size'

const DEFAULT_HEIGHT = 30

/**
 * The axis under the plot. On categories, as by default, a tick per datum,
 * labelled with the datum's value under `dataKey`, as it is, or as
 * `tickFormat` writes it; where their labels would run into each other, every
 * second, third… of those that show, from the first, keeps its tick and its
 * label, as many as have room beside one another, and a datum with an empty
 * label keeps no tick. With `type="number"`, each datum at its
 * value under `dataKey` along a straight scale, from the lowest to the
 * highest, or from `min` to `max`, with ticks at round values or at the
 * `ticks` given, read as numbers in the app's locale (`LOCALE_ID`), or as
 * `tickFormat` writes them. A chart takes one x axis: a second one throws.
 *
 * Its line runs at zero, where values rise and fall from: the left side's, or
 * the right side's where zero is on that side alone, and where it's on neither,
 * along the edge of the plot nearest to it. Its ticks and labels stay under the
 * plot, clear of values below zero.
 *
 * In a horizontal bar chart, it marks the values instead, as a y axis does:
 * about `tickCount` round values from zero, or between its `min` and its
 * `max`, read as numbers in the app's locale, or as `tickFormat` writes them,
 * and its line runs along the bottom of the plot. Its `type`, `dataKey`,
 * `ticks` and `labelFormat` count for nothing there.
 *
 * @example
 * ```html
 * <mira-x-axis dataKey="month" />
 * <mira-x-axis type="number" dataKey="time" [ticks]="months" />
 * ```
 */
@Component({
  selector: 'mira-x-axis',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => MiraXAxis) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g #axis class="mira-x-axis">
        <svg:line
          [attr.x1]="chart.plot().left"
          [attr.x2]="chart.plot().left + chart.plot().width"
          [attr.y1]="baseline()"
          [attr.y2]="baseline()"
        />
        @for (tick of labelledTicks(); track tick.value) {
          <svg:g
            [attr.transform]="'translate(' + tick.offset + ',' + bottom() + ')'"
          >
            <svg:line [attr.y2]="tickEnd" />
            <svg:text
              #label
              dy="0.71em"
              text-anchor="middle"
              [attr.y]="labelStart"
            >
              {{ tick.label }}
            </svg:text>
          </svg:g>
        }
      </svg:g>
    </ng-template>
  `,
  styles: `
    .mira-x-axis {
      font-size: ${AXIS_FONT_SIZE}px;
    }

    line {
      stroke: var(--_mira-axis-color);
    }

    text {
      fill: var(--_mira-axis-color);
    }
  `,
})
export class MiraXAxis extends MiraChartLayer {
  /**
   * The key of each datum's category, or of its value on a number axis: a
   * number, or a date, as its time in ms. Without one, the data's indexes.
   * In a horizontal bar chart, where the x axis marks the values, it counts
   * for nothing: the y axis' `dataKey` labels the data.
   */
  readonly dataKey = input<string>()

  /**
   * What the axis lays out: categories, a place per datum, by default, or
   * numbers, each datum at its value. A chart with a band per datum, such as
   * the bar chart, takes categories only. In a horizontal bar chart, the axis
   * marks the values, whatever its type.
   */
  readonly type = input<AxisScale['type']>('category')

  /**
   * On a number axis, the value it starts at, at the left edge of the plot,
   * exactly: a number, or a date, as its time in ms. Unset, the data's lowest.
   * Set below it, as at midnight for a day that has data from the morning on,
   * it leaves room before the data; set above it, it shows what comes from
   * there on: the data before aren't drawn, a line is cut at the edge, the
   * pointer doesn't find them, and the y axes don't fit them, unless there are
   * none between the axis' ends. Given along with `max`, the axis runs between
   * the two without data too; the lower of the two is its start, whichever way
   * round they come, and the same value for both counts as none. On categories
   * it counts for nothing. In a horizontal bar chart, where the axis marks the
   * values, it starts at it as a y axis does.
   */
  readonly min = input<number | undefined, NumberOrDate>(undefined, {
    transform: optionalNumberOrTime,
  })

  /**
   * On a number axis, the value it ends at, at the right edge of the plot,
   * exactly: a number, or a date, as its time in ms, as `min` is where it
   * starts. Unset, the data's highest. On categories it counts for nothing. In
   * a horizontal bar chart, where the axis marks the values, it ends at it as a
   * y axis does.
   */
  readonly max = input<number | undefined, NumberOrDate>(undefined, {
    transform: optionalNumberOrTime,
  })

  /**
   * On a number axis, the values to put ticks at, numbers or dates: those past
   * the axis' ends, the data's lowest and highest value or its own `min` and
   * `max`, are left out, and where their labels would run into each other,
   * every second, third… from the lowest, as many as have room. Unset, about
   * `tickCount` round values. In a horizontal bar chart, they count for
   * nothing: the axis takes round values there.
   */
  readonly ticks = input<
    readonly number[] | undefined,
    ReadonlyArray<number | Date> | undefined
  >(undefined, { transform: (values) => values?.map(Number) })

  /**
   * On a number axis without `ticks`, about how many ticks to show, 5 by
   * default: round values, 1, 2 or 5 times a power of ten apart, within the
   * axis' ends, so it may show a few more or a few fewer. In a horizontal bar
   * chart, about how many to show along the values, from zero, rounded out to
   * round ticks as a y axis' are. Where their labels would run into each
   * other, the axis asks for fewer, one at a time, as long as more than 2,
   * so their steps stay round.
   */
  readonly tickCount = input(DEFAULT_TICK_COUNT, {
    transform: numberAttribute,
  })

  /**
   * Writes a value along the axis as text: `(value) => string`. It labels the
   * ticks, and each datum unless `labelFormat` does. On categories, it takes
   * each datum's value under `dataKey` as it is in the data, a text or a
   * `Date`, say, or without a `dataKey`, its index; a datum without a value
   * there has an empty label. On a number axis, it takes a number, a date's
   * time in ms too. `Intl.DateTimeFormat`'s `format` takes a `Date` and a time
   * alike.
   *
   * Unset, categories read as they are, and numbers in the app's locale: at a
   * tick, with as many decimals as the ticks have; at a datum, with three at
   * most, or below 1, three digits of its own. In a horizontal bar chart, it
   * writes the values instead, as a y axis' does: at the ticks, and in the
   * tooltip, unless a series has a `valueFormat` of its own.
   */
  // Whatever is under the dataKey: the app's own function says what it takes.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly tickFormat = input<(value: any) => string>()

  /**
   * Writes each datum's value along the axis as its label: `(value) => string`,
   * which takes what `tickFormat` takes. The labels title the tooltip, and
   * parts of your own read them from the chart's `labels`. Unset, `tickFormat`
   * writes them. Give it a finer format than the ticks', as "January 2026" over
   * a tick that says "Jan". In a horizontal bar chart, it counts for nothing:
   * the y axis labels the data there.
   */
  // Whatever is under the dataKey: the app's own function says what it takes.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly labelFormat = input<(value: any) => string>()

  /** The room the axis takes under the plot, in px: 30 by default. */
  readonly height = input<number, unknown>(DEFAULT_HEIGHT, {
    transform: (value) => optionalNumber(value) ?? DEFAULT_HEIGHT,
  })

  /**
   * How far each datum's label reaches along the axis on categories, in px:
   * its width, as the axis draws it. The chart keeps the ticks of those that
   * have room.
   *
   * @internal
   */
  readonly categoryLabelSizes = computed(() =>
    this.#categoryLabels().map(this.#labelSize().width),
  )

  protected readonly chart = inject(MiraCartesianContext)

  // The axis as drawn, and its labels, in the order of its ticks: the page
  // styles them as it draws them.
  protected readonly axis = viewChild<ElementRef<SVGGElement>>('axis')
  protected readonly labelElements =
    viewChildren<ElementRef<SVGTextElement>>('label')

  // How far down from the bottom of the plot, where they hang, a tick ends,
  // and its label starts.
  protected readonly tickEnd = TICK_SIZE
  protected readonly labelStart = LABEL_OFFSET

  // Where the ticks and labels hang from: the bottom of the plot.
  protected readonly bottom = computed(
    () => this.chart.plot().top + this.chart.plot().height,
  )

  // Where the axis line runs: at zero, kept on the plot, on the left y scale,
  // or on the right one where there are values on that side alone, or zero is
  // there alone, so that bars measured there grow from the line. In a
  // horizontal chart, where the y scale lays the data out and the axis marks
  // the values, along the bottom of the plot.
  protected readonly baseline = computed(() => {
    const yScale = this.chart.yScale()

    if (yScale.type === 'category') return this.bottom()

    const sides = this.chart.series().map((series) => series.yAxis())
    const scales = [
      ...(sides.includes('left') ? [yScale] : []),
      ...(sides.includes('right') ? [this.chart.rightYScale()] : []),
    ]
    const scale = scales.find(({ domain }) => holdsZero(domain)) ?? scales.at(0)

    return placeWithin(scale ?? yScale, 0)
  })

  // The x scale's ticks, labelled: values on a number axis and in a horizontal
  // chart, and elsewhere the data's categories, a tick's value being a datum's
  // index. The ticks are keyed by that value, not by their label, which can
  // repeat, nor by their place in the list, which shifts once some are left
  // out.
  protected readonly labelledTicks = computed(() => {
    const { type, ticks } = this.chart.xScale()

    if (type === 'number') {
      return labelTicks(ticks, this.tickFormat(), this.#locale)
    }

    const labels = this.#categoryLabels()

    return ticks.map((tick) => ({ ...tick, label: labels[tick.value] }))
  })

  readonly #locale = inject(LOCALE_ID)

  // The room the axis' labels take, as it draws them.
  readonly #labelSize = injectLabelSize(this.axis, this.labelElements)

  // Each datum's label on categories: the axis draws those whose ticks the
  // chart keeps, and measures them all.
  readonly #categoryLabels = computed(() => {
    const format = this.tickFormat()

    return this.chart.categories().map((category) => labelOf(category, format))
  })

  /**
   * How wide the labels of `ticks` of numbers are, in px, as the axis writes
   * them, on a number axis and in a horizontal bar chart, and draws them: the
   * chart asks of each set of ticks it could take, and keeps the one whose
   * labels have room. Read in a `computed`, it follows the axis' format and
   * its labels' style.
   *
   * @internal
   */
  numberLabelWidths(ticks: readonly Tick[]): number[] {
    const { width } = this.#labelSize()

    return labelTicks(ticks, this.tickFormat(), this.#locale).map(({ label }) =>
      width(label),
    )
  }
}
