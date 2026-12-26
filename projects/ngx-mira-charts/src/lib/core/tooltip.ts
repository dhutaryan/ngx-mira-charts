import { NgTemplateOutlet } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  type ElementRef,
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
import { clamp } from './utils/clamp'
import type { Extent } from './utils/extent'
import { type Size, sameSize } from './utils/size'

// The room between the box and the datum beside it, and between the box and
// the pointer, in px: it clears the halo around a line's active dot.
const GAP = 12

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
   * The value as text, as the tooltip's own box writes it: by the
   * `valueFormat` of the series or the pie, or else by the `tickFormat` of the
   * series' axis, or else as a number in the app's locale.
   */
  readonly formattedValue: string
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
   * The datum's label, as the chart's `labels` has it, or in a pie chart its
   * name: the title of the tooltip's own box.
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
 *         <li>{{ item.name }}: {{ item.formattedValue }}</li>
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
 * datum's label, then a row for each visible series with a value there, in
 * the order the series are written. In a pie chart, the name of the slice
 * under the pointer, then a row for each pie with a slice for it, in the
 * order the pies are written. A row has its color, the series' or the
 * datum's, its name and the value. Where there's no value, the tooltip doesn't
 * show.
 *
 * The `valueFormat` of the series, or of the pie, writes the value. Without
 * one, a series' value takes the `tickFormat` of the axis it's measured on, so
 * a unit given to the axis is in the tooltip too. Without either, it's a number
 * in the app's locale (`LOCALE_ID`), with three decimals at most, or three
 * digits of its own below 1: 0.0004 rather than 0.
 *
 * The box goes past the datum, or past the edge of its band in a chart with
 * bands: on its right where it fits, else on its left. It follows the pointer
 * up and down: below it where it fits, else above. Where it fits on neither
 * side, it's pressed onto the plot, over the datum. In a horizontal bar
 * chart, the other way round: below the datum's band where it fits, else
 * above it, and it follows the pointer left and right, right of it where it
 * fits, else left of it.
 *
 * In a pie chart, it goes beside the pie, on the side of the slice under the
 * pointer, so it doesn't cover the pie: on the pie's right for a slice in its
 * right half, else on its left; and level with the slice's middle on the
 * pie's edge, above that point for a slice in the upper half, else below. It
 * stays put as the pointer moves about the slice. Where it fits on neither
 * side, it's pressed onto the room the margin leaves, on the slice's side.
 *
 * A box bigger than the plot starts at its edge and runs past it, and past the
 * chart, without widening the page.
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
              @let item = row.item;

              <span
                class="mira-tooltip-swatch"
                [style.background]="item.color"
              ></span>
              <span>{{ item.name }}</span>
              <span class="mira-tooltip-value">{{ item.formattedValue }}</span>
            }
          </div>
        }
      </div>
    }
  `,
  styles: `
    /* Over the legend, wherever either is written: a box bigger than the plot
       runs past it, onto the legend. Past the chart too: contained, it doesn't
       widen the page then, which would scroll sideways while the box shows. */
    :host {
      position: absolute;
      inset: 0;
      z-index: 1;
      contain: layout;
    }

    /* Where the box goes, as big as the box, which is measured there to keep
       it on the plot. */
    .mira-tooltip-frame {
      position: absolute;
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

  // The rows of the tooltip's own box: the items, each with its key, so a row
  // stays with its series, or its pie, as others come and go.
  protected readonly rows = computed(() => this.#source.content()?.rows ?? [])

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
        [anchor.left, anchor.right],
        size.width,
        [left, left + width],
        anchor.preferredSide?.x === 'left',
      ),
      top: beside(
        [anchor.top, anchor.bottom],
        size.height,
        [top, top + height],
        anchor.preferredSide?.y === 'above',
      ),
    }
  })

  // The box, while it shows, to measure.
  protected readonly frame = viewChild<ElementRef<HTMLElement>>('frame')

  // What the chart has under the pointer, and where.
  readonly #source = inject(TooltipSource)

  // The box's size, as the browser last laid it out.
  readonly #size = signal<Size>({ width: 0, height: 0 }, { equal: sameSize })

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
}

// The box's size as laid out, in the svg's px: a transform on the page around
// the chart scales both alike.
function sizeOf(element: HTMLElement): Size {
  return { width: element.offsetWidth, height: element.offsetHeight }
}

// Where a box of `size` starts along one axis of the plot, from `start` to
// `end`, beside something from `from` to `to` there, with a gap between them:
// after it where the box fits on the plot, else before it, or with
// `preferBefore`, the other way round. Where it fits on neither side, it's
// pressed onto the plot, as near the side it prefers as it goes.
function beside(
  [from, to]: Extent,
  size: number,
  [start, end]: Extent,
  preferBefore: boolean,
): number {
  const before = from - GAP - size
  const after = to + GAP
  const places = preferBefore ? [before, after] : [after, before]
  const fits = (place: number): boolean => place >= start && place + size <= end

  return places.find(fits) ?? clamp(places[0], start, end - size)
}
