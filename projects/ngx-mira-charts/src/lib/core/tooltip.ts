import { NgTemplateOutlet } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  type ElementRef,
  LOCALE_ID,
  TemplateRef,
  afterRenderEffect,
  computed,
  contentChild,
  inject,
  signal,
  viewChild,
} from '@angular/core'

import { TooltipSource } from './tooltip-source'
import type { ChartDatum } from './types'

// The room between the box and the datum beside it, and between the box and
// the pointer, in px: it clears the halo around a line's active dot.
const GAP = 12

type Size = { readonly width: number; readonly height: number }

/**
 * A value at the datum under the pointer: a series', or in a pie chart a
 * pie's.
 */
export type TooltipItem = {
  /**
   * What the series or the pie is called: its `name`, or its `dataKey`
   * without one.
   */
  readonly name: string
  /** The key of its values. */
  readonly dataKey: string
  /** The value, as it is in the data. */
  readonly value: number
  /**
   * The series' color, or in a pie chart the datum's: its own, or a `var()`
   * of the palette's custom properties, so use it in CSS, as the tooltip's
   * own swatches do.
   */
  readonly color: string
}

/**
 * What a template of your own for the tooltip gets (`MiraTooltipContent`):
 * the items as `let-items`, then `label`, `datum` and `index`.
 */
export type TooltipContext = {
  /**
   * A value for each visible series that has one at the datum, in the order
   * the series are written, or in a pie chart for each pie with a slice for
   * it, in the order the pies are written: the rows of the tooltip's own
   * box. Never empty: where there's no value, the tooltip doesn't show.
   */
  readonly $implicit: readonly TooltipItem[]
  /**
   * The datum's label along x, or in a pie chart its name: the title of the
   * tooltip's own box.
   */
  readonly label: string
  /**
   * The datum itself, its row of the chart's data. It's typed as any row:
   * read a field of yours as `$any(datum).solar`, or in a method of yours that
   * knows the row's type.
   */
  readonly datum: ChartDatum
  /** The datum's index in the data. */
  readonly index: number
}

/**
 * Marks a template of your own for `<mira-tooltip>`. It replaces the whole
 * box, border and background too; the tooltip still places it, and shows it
 * while the datum under the pointer has a value to show. Its context is a
 * `TooltipContext`, and typed: `let-items` holds a `TooltipItem` for each
 * value at the datum, and `label`, `datum` and `index` describe the datum.
 *
 * @example
 * ```html
 * <mira-tooltip>
 *   <ng-template miraTooltipContent let-items let-label="label">
 *     <div class="my-tooltip">
 *       <b>{{ label }}</b>
 *       <ul>@for (item of items; track item.dataKey) {
 *         <li>{{ item.name }}: {{ item.value }} kW</li>
 *       }</ul>
 *     </div>
 *   </ng-template>
 * </mira-tooltip>
 * ```
 */
@Directive({ selector: 'ng-template[miraTooltipContent]' })
export class MiraTooltipContent {
  /**
   * Types the template's context, for Angular's template checks.
   *
   * @internal
   */
  static ngTemplateContextGuard(
    directive: MiraTooltipContent,
    context: unknown,
  ): context is TooltipContext {
    return true
  }
}

/**
 * Shows the values at the datum under the pointer, in a box beside it: the
 * datum's label along x, then a row for each visible series with a value
 * there, in the order the series are written. In a pie chart, the name of the
 * slice under the pointer, then a row for each pie with a slice for it, in
 * the order the pies are written. A row has its color, the series' or the
 * datum's, its name and the value, as a number in the app's locale
 * (`LOCALE_ID`), with three decimals at most, or three digits of its own below
 * 1: 0.0004 rather than 0. Where there's no value, the tooltip doesn't show.
 *
 * The box goes past the datum, or past the edge of its band in a chart with
 * bands: on its right where it fits, else on its left. It follows the pointer
 * up and down: below it where it fits, else above. Where it fits on neither
 * side, it's pressed onto the plot, over the datum.
 *
 * In a pie chart, it goes beside the pie, on the side of the slice under the
 * pointer, so it doesn't cover the pie: on the pie's right for a slice in its
 * right half, else on its left; and level with the slice's middle on the
 * pie's edge, above that point for a slice in the upper half, else below. It
 * stays put as the pointer moves about the slice. Where it fits on neither
 * side, it's pressed onto the room the margin leaves, on the slice's side.
 *
 * A box bigger than the plot starts at its edge and runs past it.
 *
 * The box's text takes the chart's `color`. The rest are CSS custom
 * properties, to set anywhere above the tooltip:
 *
 * - `--mira-font-size`: the size of the text, `0.75rem` by default; the room
 *   around the text follows it;
 * - `--mira-tooltip-background`: the box, the chart's `--mira-background` by
 *   default;
 * - `--mira-tooltip-border-color`: its border, the chart's
 *   `--mira-grid-color` by default.
 *
 * For a box of your own, write its template inside, as an `<ng-template
 * miraTooltipContent>`, and import `MiraTooltipContent` along with
 * `MiraTooltip`: without it, the template goes unnoticed, and the tooltip
 * shows its own box.
 *
 * @example
 * ```html
 * <mira-line-chart [data]="day">
 *   <mira-x-axis dataKey="hour" />
 *   <mira-y-axis />
 *   <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
 *   <mira-tooltip />
 * </mira-line-chart>
 * ```
 */
@Component({
  selector: 'mira-tooltip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  template: `
    @if (context(); as context) {
      <div
        #frame
        class="mira-tooltip-frame"
        [style.left.px]="position()?.left"
        [style.top.px]="position()?.top"
      >
        @if (template(); as template) {
          <ng-container
            [ngTemplateOutlet]="template"
            [ngTemplateOutletContext]="context"
          />
        } @else {
          <div class="mira-tooltip">
            <div class="mira-tooltip-label">{{ context.label }}</div>
            @for (row of rows(); track row.key) {
              <span
                class="mira-tooltip-swatch"
                [style.background]="row.color"
              ></span>
              <span>{{ row.name }}</span>
              <span class="mira-tooltip-value">{{ row.value }}</span>
            }
          </div>
        }
      </div>
    }
  `,
  styles: `
    /* Where the box goes, as big as the box, which is measured there to keep
       it on the plot. Over the legend, wherever either is written: a box
       bigger than the plot runs past it, onto the legend. */
    .mira-tooltip-frame {
      position: absolute;
      z-index: 1;
      width: max-content;
    }

    /* A grid, so the values line up from row to row, at its right edge. It
       sets no color of its own: a series in currentColor has the same color
       in its swatch as in the svg, unless a color is set on the tooltip or
       around it. */
    .mira-tooltip {
      display: grid;
      grid-template-columns: auto 1fr auto;
      column-gap: 0.5em;
      align-items: center;
      padding: 0.5em 0.75em;
      border: 1px solid
        var(--mira-tooltip-border-color, var(--_mira-grid-color));
      border-radius: 4px;
      /* What's behind the chart, but Canvas rather than the theme's white
         where light-dark() is missing: the text follows the page's scheme
         there, and the box has to as well. */
      background: var(
        --mira-tooltip-background,
        var(--mira-background, Canvas)
      );
      box-shadow: 0 2px 6px rgb(0 0 0 / 15%);
      font-size: var(--mira-font-size, 0.75rem);
      line-height: 1.6;
    }

    .mira-tooltip-label {
      grid-column: 1 / -1;
    }

    /* Kept in forced colors and in print, as the series keep theirs in the
       svg. */
    .mira-tooltip-swatch {
      width: 0.75em;
      height: 0.75em;
      border-radius: 50%;
      forced-color-adjust: none;
      print-color-adjust: exact;
    }

    .mira-tooltip-value {
      padding-inline-start: 0.75em;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      text-align: end;
    }
  `,
})
export class MiraTooltip {
  // What the tooltip shows while a datum is under the pointer, as a template
  // of your own gets it; null where it has no value to show.
  protected readonly context = computed<TooltipContext | null>(() => {
    const content = this.#source.content()

    if (content === null) return null

    const { label, datum, index, rows } = content

    return { $implicit: rows.map(({ item }) => item), label, datum, index }
  })

  // The rows of the tooltip's own box: the items, with their values as text,
  // each with its key, so a row stays with its series, or its pie, as others
  // come and go.
  protected readonly rows = computed(() =>
    (this.#source.content()?.rows ?? []).map(({ key, item }) => ({
      ...item,
      key,
      value: this.#format(item.value),
    })),
  )

  // A template of your own for the box, if there's one.
  protected readonly template = contentChild(MiraTooltipContent, {
    read: TemplateRef,
  })

  // Where the box goes, in the svg's px: beside what the chart puts it beside.
  protected readonly position = computed(() => {
    const anchor = this.#source.anchor()

    if (anchor === null) return null

    const { left, top, width, height } = this.#source.bounds()
    const size = this.#size()

    return {
      left: beside(
        anchor.left - GAP,
        anchor.right + GAP,
        size.width,
        left,
        width,
        anchor.preferredSide?.x === 'left',
      ),
      top: beside(
        anchor.top - GAP,
        anchor.bottom + GAP,
        size.height,
        top,
        height,
        anchor.preferredSide?.y === 'above',
      ),
    }
  })

  // The box, while it shows, to measure.
  protected readonly frame = viewChild<ElementRef<HTMLElement>>('frame')

  // What the chart has under the pointer, and where.
  readonly #source = inject(TooltipSource)

  // The box's size, as the browser last laid it out.
  readonly #size = signal<Size>(
    { width: 0, height: 0 },
    { equal: (a, b) => a.width === b.width && a.height === b.height },
  )

  readonly #locale = inject(LOCALE_ID)
  // At most three decimals, or, below 1, three digits of the value's own:
  // 0.0004 rather than 0.
  readonly #decimals = new Intl.NumberFormat(this.#locale, {
    maximumFractionDigits: 3,
  })

  readonly #digits = new Intl.NumberFormat(this.#locale, {
    maximumSignificantDigits: 3,
  })

  /** @internal */
  constructor() {
    // The box is measured after a render that changes what it shows, and
    // placed again before the page is painted: a new box shows where it fits.
    afterRenderEffect({
      earlyRead: () => {
        this.context()
        this.template()

        const frame = this.frame()?.nativeElement

        return frame ? sizeOf(frame) : null
      },
      write: (measured) => {
        const size = measured()

        if (size) this.#size.set(size)
      },
    })

    // And again whenever it changes size on its own, as a box of your own can
    // with an image that loads: then it's placed again a frame later.
    afterRenderEffect((onCleanup) => {
      const frame = this.frame()?.nativeElement

      if (!frame) return

      const observer = new ResizeObserver(() => this.#size.set(sizeOf(frame)))

      observer.observe(frame)
      onCleanup(() => observer.disconnect())
    })
  }

  #format(value: number): string {
    return (Math.abs(value) < 1 ? this.#digits : this.#decimals).format(value)
  }
}

// The box's size as laid out, in the svg's px: a transform on the page around
// the chart scales both alike.
function sizeOf(element: HTMLElement): Size {
  return { width: element.offsetWidth, height: element.offsetHeight }
}

// Where a box of `size` starts along one axis of the plot, beside something:
// `after` is where it starts past that thing, and `before` where it ends
// short of it. Past it where the box fits on the plot, else short of it,
// else as near past it as the plot allows. With `preferBefore`, short of it
// where it fits, else past it, else against the plot's start.
function beside(
  before: number,
  after: number,
  size: number,
  start: number,
  length: number,
  preferBefore: boolean,
): number {
  const end = start + length
  const fitsAfter = after + size <= end
  const fitsBefore = before - size >= start

  if (preferBefore) {
    if (fitsBefore) return before - size
    if (fitsAfter) return after

    return start
  }

  if (fitsAfter) return after
  if (fitsBefore) return before - size

  return Math.max(start, Math.min(after, end - size))
}
