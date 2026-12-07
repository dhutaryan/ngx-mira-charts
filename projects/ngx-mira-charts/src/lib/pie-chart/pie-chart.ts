import {
  ChangeDetectionStrategy,
  Component,
  type Signal,
  computed,
  contentChildren,
  forwardRef,
  input,
  linkedSignal,
  model,
} from '@angular/core'

import {
  CHART_STYLES,
  CHART_TEMPLATE,
  type ChartMove,
  MiraChart,
} from '../core/chart'
import { LayerOutlet } from '../core/layer-outlet'
import { type LegendEntry, LegendSource } from '../core/legend-source'
import { TooltipSource } from '../core/tooltip-source'
import { paletteColors } from '../core/theme'
import type { ChartMargin, PlotArea } from '../core/types'
import { valueAt } from '../core/utils/data'
import { paletteSlots } from '../core/utils/palette'
import { type Point, polarOf } from '../core/utils/path'
import { MiraPie } from './pie'
import { type ActiveSlice, MiraPieContext } from './pie-context'
import { PieTooltipSource } from './pie-tooltip-source'

// The room a pie chart leaves between its edges and its pies, on the sides
// its `margin` doesn't set: the same on every side, so the pies sit in the
// middle of the chart.
const DEFAULT_MARGIN: ChartMargin = {
  top: 10,
  right: 10,
  bottom: 10,
  left: 10,
}

/**
 * A chart of pies (`MiraPie`), in the middle of the room its margin leaves,
 * and as big as fits there. What's in it comes as content, drawn in the
 * order it's written, so the first one ends up at the bottom. What it tells
 * the parts in it, `center`, `radius` and the rest, is described on
 * `MiraPieContext`, which parts of your own inject.
 *
 * Its colors are CSS custom properties, to set anywhere above the chart:
 *
 * - `--mira-palette-color-1` to `--mira-palette-color-8`: the colors of the
 *   slices without one of their own (`colorKey`), by their names, in the
 *   order the names come in the data. A name keeps its color while it's in
 *   the data, and one that leaves it leaves its color to the next name that
 *   comes. Past the eighth, a name takes `--mira-palette-color-9` and on
 *   where they're set, and the colors from the first again where they
 *   aren't;
 * - `--mira-background`: what's behind the chart, for the thin line that
 *   keeps the slices apart. `Canvas` by default, the browser's own
 *   background for the scheme: set it wherever what's behind the chart has
 *   another color, a card or the page itself.
 *
 * Unset, they suit the `color-scheme` the chart is in, as in the other
 * charts.
 *
 * @example
 * ```html
 * <mira-pie-chart [data]="uses" nameKey="use">
 *   <mira-pie dataKey="kwh" />
 * </mira-pie-chart>
 * ```
 */
@Component({
  selector: 'mira-pie-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LayerOutlet],
  providers: [
    { provide: MiraPieContext, useExisting: forwardRef(() => MiraPieChart) },
    { provide: TooltipSource, useClass: PieTooltipSource },
    { provide: LegendSource, useExisting: forwardRef(() => MiraPieChart) },
  ],
  template: CHART_TEMPLATE,
  styles: CHART_STYLES,
})
export class MiraPieChart extends MiraChart implements MiraPieContext {
  /**
   * The key of each datum's name, what its slices are told apart by: a
   * name keeps its color in every pie of the chart while it's in the data,
   * and data with the same name share it. Unset, or where a datum has no
   * value under it, a datum's name is its index: "0", "1"…
   */
  readonly nameKey = input<string>()

  /**
   * The key of a datum's own color, any CSS color, such as `"#d97706"`. A
   * name with a datum that has one, the first if more do, takes that color
   * for its slices in every pie of the chart, and none from the palette, so
   * the names after it go on from the color before. A value that isn't
   * text, or is blank, counts as none.
   */
  readonly colorKey = input<string>()

  /**
   * The names whose slices the pies leave out, in every pie: the other
   * slices close up to fill the circle, and keep their colors, as a hidden
   * name keeps its own for when it's shown again. A datum without a name
   * goes by its index, `"0"`, `"1"`… None by default. A toggleable legend
   * hides names and shows them again here: bind it as `[(hiddenNames)]` to
   * keep them in your app's state too.
   */
  readonly hiddenNames = model<readonly string[]>([])

  // The members here that implement `MiraPieContext` carry no docs of their
  // own: theirs are on the context, and an IDE shows them here too. Those it
  // takes from `MiraChart`, `data`, `size`, `pointer` and
  // `animationProgress`, have the base's.
  readonly plot = computed<PlotArea>(() => {
    const { width, height } = this.size()
    const { top, right, bottom, left } = this.marginWithLegend(DEFAULT_MARGIN)

    return {
      left,
      top,
      width: Math.max(0, width - left - right),
      height: Math.max(0, height - top - bottom),
    }
  })

  readonly center = computed<Point>(() => {
    const { left, top, width, height } = this.plot()

    return { x: left + width / 2, y: top + height / 2 }
  })

  readonly radius = computed(() => {
    const { width, height } = this.plot()

    return Math.min(width, height) / 2
  })

  readonly pies = contentChildren(MiraPie)

  readonly names = computed<readonly string[]>(
    () => {
      const key = this.nameKey()

      // A datum without a name takes its index, as without a `nameKey`: data
      // without names would share one color, and a `nameKey` the data don't
      // have would draw the whole pie in it.
      return this.data().map(
        (datum, index) =>
          (key === undefined ? '' : String(valueAt(datum, key) ?? '')) ||
          String(index),
      )
    },
    // The same names keep the palette as it is when only the values change.
    { equal: sameItems },
  )

  // Each name's slot, as the color the theme or the app gives it.
  readonly palette = computed<ReadonlyMap<string, string>>(() =>
    paletteColors(this.#paletteSlots()),
  )

  readonly active = computed<ActiveSlice | null>(() => {
    const slice = this.#slice()

    if (slice === null) return null

    const { index, angle, x, y } = slice

    return {
      index,
      datum: this.data()[index],
      name: this.names()[index],
      angle,
      x,
      y,
    }
  })

  readonly activeIndex = computed(() => this.active()?.index ?? null)

  readonly colors = computed<readonly string[]>(
    () => {
      const own = this.#ownColors()
      const palette = this.palette()

      // A name without a color of its own has one in the palette.
      return this.names().map((name) => own.get(name) ?? palette.get(name)!)
    },
    { equal: sameItems },
  )

  /**
   * What a legend lists for the chart: each name once, where it first comes
   * in the data, in its color, which every datum with it has, hidden ones
   * too, and what hides it or shows it again.
   *
   * @internal
   */
  readonly legendEntries = computed<readonly LegendEntry[]>(() => {
    const names = this.names()
    const colors = this.colors()
    const hidden = new Set(this.hiddenNames())
    const colorOf = new Map(names.map((name, index) => [name, colors[index]]))

    return Array.from(colorOf, ([name, color]) => ({
      key: name,
      item: { name, color, icon: 'square', hidden: hidden.has(name) },
      toggle: () => this.#toggle(name),
    }))
  })

  // The move the slices make to where the chart's latest values put them: a
  // new one each time the slices of any pie change, as the values change or
  // a name is hidden or shown again, or a pie comes or goes. Only their
  // angles move: the chart's size and a pie's radii have none to move, and
  // the slices take them at once. It takes time but on the first render and
  // on the server; and a new move only as they change: `animated`, read in
  // `canAnimate`, makes one as it turns, which puts the slices in place.
  protected readonly move: Signal<ChartMove> = linkedSignal({
    source: () => this.#angles(),
    computation: (angles, previous): ChartMove => ({
      timed: this.canAnimate(previous) && previous.source !== angles,
    }),
  })

  // The slices of every pie, where the values put them: what a move takes
  // them to. A new list only as any of them changes, or a pie comes or goes.
  readonly #angles = computed(() => this.pies().map((pie) => pie.angles()))

  // The datum whose slice is under the pointer, in whichever pie, and the
  // middle of that slice. The same while the pointer moves about the slice:
  // nothing that reads it runs again.
  readonly #slice = computed(
    () => {
      const pointer = this.pointer()

      if (!pointer) return null

      const { x, y } = this.center()
      const { angle, distance } = polarOf(pointer.x - x, pointer.y - y)

      // The pie drawn last is on top, where pies overlap.
      for (const pie of [...this.pies()].reverse()) {
        const slice = pie.sliceAt(angle, distance)

        if (slice !== null) return slice
      }

      return null
    },
    {
      equal: (a, b) => a?.index === b?.index && a?.x === b?.x && a?.y === b?.y,
    },
  )

  // The color each name has of its own: the text under `colorKey` of the
  // first datum with the name that has one.
  readonly #ownColors = computed<ReadonlyMap<string, string>>(() => {
    const key = this.colorKey()
    const names = this.names()
    const own = new Map<string, string>()

    if (key === undefined) return own

    for (const [index, datum] of this.data().entries()) {
      const color = valueAt(datum, key)

      if (
        typeof color === 'string' &&
        color.trim() !== '' &&
        !own.has(names[index])
      ) {
        own.set(names[index], color)
      }
    }

    return own
  })

  // The names without a color of their own: the ones the palette colors.
  readonly #paletteNames = computed<readonly string[]>(
    () => {
      const own = this.#ownColors()

      return this.names().filter((name) => !own.has(name))
    },
    { equal: sameItems },
  )

  // The palette's slot of each name. It goes on from the slots before, so a
  // name keeps its own while it's in the data. The names come from the
  // chart's own inputs, all bound before anything reads them.
  readonly #paletteSlots = linkedSignal<
    readonly string[],
    ReadonlyMap<string, number>
  >({
    source: this.#paletteNames,
    computation: (names, previous) => paletteSlots(names, previous?.value),
  })

  // Hides the name, or shows it again.
  #toggle(name: string): void {
    this.hiddenNames.update((names) =>
      names.includes(name)
        ? names.filter((hidden) => hidden !== name)
        : [...names, name],
    )
  }
}

function sameItems<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index])
}
