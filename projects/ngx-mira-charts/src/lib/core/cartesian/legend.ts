import { NgTemplateOutlet } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  linkedSignal,
} from '@angular/core'

import type { LegendIcon, MiraSeries } from '../series'
import { CHART_THEME } from '../theme'
import { ChartLegend, MiraCartesianContext } from './cartesian-context'

/** The edge of the chart that a legend sits along. */
export type LegendPosition = 'top' | 'right' | 'bottom' | 'left'

/** A series, as the legend lists it. */
export type LegendItem = {
  /** What the series is called: its `name`, or its `dataKey` without one. */
  readonly name: string
  /**
   * The series' color: its own, or a `var()` of the palette's custom
   * properties, so use it in CSS, as the legend's own icons do.
   */
  readonly color: string
  /** The shape that marks the series: its `legendIcon`. */
  readonly icon: LegendIcon
  /** Whether the series is hidden. */
  readonly hidden: boolean
}

/**
 * What a template of your own for an item of the legend gets
 * (`MiraLegendItemContent`): the item as `let-item`.
 */
export type LegendItemContext = {
  /** The series, as the legend lists it. */
  readonly $implicit: LegendItem
}

/**
 * Marks a template of your own for what each item of `<mira-legend>` shows,
 * in place of its icon and its name. It flows as text inside the item, which
 * stays the legend's: in a toggleable legend, a button, marked `aria-pressed`,
 * that hides or shows the series. A hidden series' item takes a gray color,
 * which your template can keep or set its own from `item.hidden`. Its context
 * is a `LegendItemContext`, and typed: `let-item` holds the series' `name`,
 * `color`, `icon` and `hidden`.
 *
 * Screen readers read the template's text out, as the button's name in a
 * toggleable legend:
 *
 * - keep the series' name in it, the same whether the series is hidden or
 *   not, and show the state in the look: the button already tells it;
 * - mark what only decorates, such as a swatch or an emoji,
 *   `aria-hidden="true"`;
 * - in a toggleable legend, put no buttons or links in it, as it's inside a
 *   button.
 *
 * Forced colors replace the colors you set, and print drops backgrounds by
 * default: give what shows the series' color `forced-color-adjust: none` and
 * `print-color-adjust: exact`, as the legend's own icons have.
 *
 * @example
 * ```html
 * <mira-legend>
 *   <ng-template miraLegendItemContent let-item>
 *     <span
 *       aria-hidden="true"
 *       [style.color]="item.hidden ? null : item.color"
 *     >●</span>
 *     <b>{{ item.name }}</b>
 *   </ng-template>
 * </mira-legend>
 * ```
 */
@Directive({ selector: 'ng-template[miraLegendItemContent]' })
export class MiraLegendItemContent {
  /**
   * Types the template's context, for Angular's template checks.
   *
   * @internal
   */
  static ngTemplateContextGuard(
    directive: MiraLegendItemContent,
    context: unknown,
  ): context is LegendItemContext {
    return true
  }
}

// The height of a legend of one row along the top or the bottom, as its
// styles lay it out in the browser's default font size, in px: the row and
// the room beside it for the focus ring. The plot leaves it until the legend
// is measured, on the server.
const ROW_HEIGHT = 22

/**
 * Lists the chart's series along one of its edges, in the order they're
 * written, each with its icon in its color and its name: a stretch of line
 * marks a line, a square marks bars and areas, and a circle any other series
 * (the series' `legendIcon`). A series is called by its `name`, or its `dataKey`
 * without one. The plot leaves room for the legend, as it does for the axes,
 * and the chart stays as big as it is.
 *
 * Along the bottom, by default, or the top, the items go in rows, centered,
 * as many as they take. Up the right or the left side, they go in a column in
 * the middle of the chart's height, at most 40% of its width wide, where a
 * longer name wraps. Left and right are as the svg is drawn, in a page that
 * runs right to left too, where the y axis stays on the left. A legend on a
 * side leaves the plot no room on the server: its width is known only once
 * the browser lays it out.
 *
 * It's a list to read, unless it's `toggleable`: then each item is a button
 * that hides its series, or shows it again, and the chart fits its y axis to
 * the series that are left. The state is the series' own `hidden`, to bind
 * as `[(hidden)]`. A hidden series' item stays, grayed and struck through.
 * In a toggleable legend it's marked `aria-pressed="false"` for screen
 * readers; in a list to read, screen readers and the keyboard skip it, as the
 * chart doesn't draw it.
 *
 * The legend's text takes the `color` around it, the chart's in a chart. The
 * rest are CSS custom properties, to set anywhere above the legend:
 *
 * - `--mira-font-size`: the size of the text, `0.75rem` by default; the room
 *   around the text follows it;
 * - `--mira-legend-inactive-color`: a hidden series' item,
 *   `--mira-axis-color` by default.
 *
 * For items that show something of your own, write their template inside, as
 * an `<ng-template miraLegendItemContent>`, and import `MiraLegendItemContent`
 * along with `MiraLegend`: without it, the template goes unnoticed, and the
 * legend shows its own icon and name.
 *
 * Anywhere else on the page, name the chart with `for`. There the legend sits
 * where the page puts it, as a block, and the chart leaves it no room; its
 * `position` only picks its layout, rows for the top or the bottom, a column
 * for a side. Its colors come from above it, as in a chart, the palette's
 * too: set the custom properties on an element around both to change them
 * alike. Set on the chart alone, they don't reach the legend, which shows the
 * palette's own colors for its series.
 *
 * @example
 * ```html
 * <mira-line-chart [data]="day">
 *   <mira-x-axis dataKey="hour" />
 *   <mira-y-axis />
 *   <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
 *   <mira-line dataKey="usage" name="Usage" stroke="#3b82f6" />
 *   <mira-legend position="right" toggleable />
 * </mira-line-chart>
 * ```
 *
 * ```html
 * <header>
 *   <h2>A sunny day</h2>
 *   <mira-legend [for]="chart" />
 * </header>
 * <mira-line-chart #chart [data]="day">…</mira-line-chart>
 * ```
 */
@Component({
  selector: 'mira-legend',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  providers: [
    { provide: ChartLegend, useExisting: forwardRef(() => MiraLegend) },
  ],
  host: {
    '[attr.data-position]': 'placement()',
    '[attr.data-layout]': 'layout()',
  },
  template: `
    <ul class="mira-legend" role="list">
      @for (entry of entries(); track entry.series) {
        <li
          [attr.data-hidden]="entry.item.hidden || null"
          [attr.inert]="entry.item.hidden && !toggleable() ? '' : null"
        >
          @if (toggleable()) {
            <button
              type="button"
              class="mira-legend-item"
              [attr.aria-pressed]="!entry.item.hidden"
              (click)="toggle(entry.series)"
            >
              <ng-container
                [ngTemplateOutlet]="template() ?? own"
                [ngTemplateOutletContext]="{ $implicit: entry.item }"
              />
            </button>
          } @else {
            <ng-container
              [ngTemplateOutlet]="template() ?? own"
              [ngTemplateOutletContext]="{ $implicit: entry.item }"
            />
          }
        </li>
      }
    </ul>

    <ng-template #own let-item>
      <span class="mira-legend-label">
        <span
          class="mira-legend-icon"
          [attr.data-icon]="item.icon"
          [style.color]="item.hidden ? null : item.color"
        ></span>
        <span class="mira-legend-name">{{ item.name }}</span>
      </span>
    </ng-template>
  `,
  styles: [
    CHART_THEME,
    `
      /* Out of a chart, where the page puts it. */
      :host {
        display: block;
      }

      /* In a chart, at an edge of its svg: along the top or the bottom, as
       wide as the svg; or up a side, as tall as the svg, with the list in its
       middle, from its top where the list is taller, and no more than 40% of
       the svg's width. */
      :host([data-position]) {
        position: absolute;
      }

      :host([data-position='top']) {
        inset: 0 0 auto;
      }

      :host([data-position='bottom']) {
        inset: auto 0 0;
      }

      :host([data-position='left']) {
        inset: 0 auto 0 0;
      }

      :host([data-position='right']) {
        inset: 0 0 0 auto;
      }

      :host([data-position='left']),
      :host([data-position='right']) {
        display: flex;
        align-items: center;
        align-items: safe center;
        max-width: 40%;
      }

      /* In rows, centered; what can't wrap and is wider than the chart runs
       off its end rather than off both sides. A name too long for the room
       wraps, inside a word where it has to. The list keeps its role in
       Safari, which drops it from a list without bullets. Rows are 24px
       apart at least, center to center, whatever the font, so a button never
       touches the next. */
      .mira-legend {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        justify-content: safe center;
        gap: max(0.5em, 24px - 1.5em) 1.25em;
        margin: 0;
        padding: 0 0.75em;
        list-style: none;
        font-size: var(--mira-font-size, 0.75rem);
        line-height: 1.5;
        overflow-wrap: anywhere;
      }

      /* Room for the focus ring at the chart's edge, in a container that
       clips. */
      :host([data-position='top']) .mira-legend {
        padding-top: 4px;
      }

      :host([data-position='bottom']) .mira-legend {
        padding-bottom: 4px;
      }

      :host([data-layout='column']) .mira-legend {
        flex-direction: column;
        align-items: flex-start;
      }

      /* In a chart, an item takes the pointer that the chart's overlay lets
       through: a button, or a link in a template of your own. */
      :host([data-position]) li {
        pointer-events: auto;
      }

      /* In a toggleable legend, a button that looks just like the text of a
       list to read. */
      .mira-legend-item {
        all: unset;
        display: block;
        cursor: pointer;
      }

      /* The browser's own focus ring, clear of the text. */
      .mira-legend-item:focus-visible {
        outline: revert;
        outline-offset: 2px;
      }

      /* A hidden series' item is gray, and its own name struck through. */
      li[data-hidden] {
        color: var(--mira-legend-inactive-color, var(--_mira-axis-color));
      }

      li[data-hidden] .mira-legend-name {
        text-decoration: line-through;
      }

      @media (forced-colors: active) {
        li[data-hidden] {
          color: GrayText;
        }
      }

      /* The legend's own item: the icon beside the name, by the first line of
       a name that wraps. */
      .mira-legend-label {
        display: flex;
        gap: 0.5em;
      }

      /* The series' icon, in its color, set on it; or, for a hidden series, in
       the item's. Kept in forced colors and in print as well, which drops
       backgrounds by default, as the series keep their colors in the svg:
       it's what tells them apart. As wide as the widest icon, so the names
       line up in a column, and as tall as a line. */
      .mira-legend-icon {
        display: grid;
        flex: none;
        place-items: center;
        width: 1em;
        height: 1.5em;
        forced-color-adjust: none;
        print-color-adjust: exact;
      }

      /* A circle, for a series that sets no icon. */
      .mira-legend-icon::before {
        content: '';
        width: 0.75em;
        height: 0.75em;
        border-radius: 50%;
        background: currentColor;
      }

      /* A square, for bars and areas. */
      .mira-legend-icon[data-icon='square']::before {
        border-radius: 0.125em;
      }

      /* A stretch of line, as thick as a line is drawn by default. */
      .mira-legend-icon[data-icon='line']::before {
        width: 100%;
        height: 2px;
        border-radius: 0;
      }
    `,
  ],
})
export class MiraLegend implements ChartLegend {
  /** The edge of the chart the legend sits along: `'bottom'` by default. */
  readonly position = input<LegendPosition>('bottom')

  /**
   * Whether a click on an item, or Enter or Space on it, hides its series or
   * shows it again. Off by default: the legend is then a list to read.
   */
  readonly toggleable = input(false, { transform: booleanAttribute })

  /**
   * The chart whose series the legend lists, for a legend out of it: give
   * the chart a reference, `<mira-line-chart #chart>`, and name it,
   * `<mira-legend [for]="chart" />`. Unset, the chart the legend is in. With
   * no chart, as while a chart named through a query by its class,
   * `viewChild(MiraLineChart)`, is in an `@if` that's off, the legend lists
   * nothing.
   */
  readonly for = input<MiraCartesianContext>()

  /**
   * The room the legend takes from the chart along its edge, in px: its
   * height along the top or the bottom, its width up a side, as the browser
   * last laid it out there. Until then, a row's height along the top or the
   * bottom, and none on a side.
   *
   * @internal
   */
  readonly room = computed(
    () => this.#measured() ?? (inRows(this.position()) ? ROW_HEIGHT : 0),
  )

  // Where the legend sits: at an edge of the chart it's in. Out of a chart,
  // where the page puts it.
  protected readonly placement = computed(() =>
    this.#parent ? this.position() : null,
  )

  // How it lays out its items: in rows, or in a column.
  protected readonly layout = computed(() =>
    inRows(this.position()) ? 'rows' : 'column',
  )

  // What the legend lists: each series of the chart it names, or of the one
  // it's in, hidden ones too.
  protected readonly entries = computed(() => {
    const all = (this.for() ?? this.#parent)?.series() ?? []

    return all.flatMap((series) => {
      const name = nameOf(series)

      if (name === null) return []

      const item: LegendItem = {
        name,
        color: series.color(),
        icon: series.legendIcon,
        hidden: series.hidden(),
      }

      return { series, item }
    })
  })

  // A template of your own for the items, if there's one.
  protected readonly template = contentChild(MiraLegendItemContent, {
    read: TemplateRef,
  })

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  // The chart the legend is in, if it's in one.
  readonly #parent = inject(MiraCartesianContext, { optional: true })
  // The room the legend took, as the browser last laid it out: none yet on a
  // side it has just moved to, which the old room says nothing about.
  readonly #measured = linkedSignal<LegendPosition, number | null>({
    source: this.position,
    computation: () => null,
  })

  /** @internal */
  constructor() {
    const parent = this.#parent
    const destroyRef = inject(DestroyRef)

    // Out of a chart, there's no room to leave the legend, and nothing to
    // measure.
    if (!parent) return

    // The legend is measured after a render that changes what it lists, how
    // it shows it, its side, or the chart's size, which can wrap it onto more
    // rows or fewer; and the plot leaves it room before the page is painted.
    afterRenderEffect({
      earlyRead: () => {
        this.entries()
        this.template()
        parent.size()

        return this.#measure()
      },
      write: (room) => this.#measured.set(room()),
    })

    // And again whenever it changes size on its own, as when a font loads,
    // or an item of your own that changes, padding and border included: then
    // the plot follows a frame later.
    afterNextRender(() => {
      const observer = new ResizeObserver(() =>
        this.#measured.set(this.#measure()),
      )

      observer.observe(this.#host, { box: 'border-box' })
      destroyRef.onDestroy(() => observer.disconnect())
    })
  }

  // Hides the series, or shows it again.
  protected toggle(series: MiraSeries): void {
    series.hidden.update((hidden) => !hidden)
  }

  // The room the legend takes along its edge as laid out, in the svg's px: a
  // transform on the page around the chart scales both alike.
  #measure(): number {
    const { offsetWidth, offsetHeight } = this.#host

    return inRows(this.position()) ? offsetHeight : offsetWidth
  }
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

// Whether a legend on this side lists its items in rows, rather than in a
// column.
function inRows(side: LegendPosition): boolean {
  return side === 'top' || side === 'bottom'
}
