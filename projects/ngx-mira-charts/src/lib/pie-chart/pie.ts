import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
} from '@angular/core'

import { MiraChartLayer, MiraLayerContent } from '../core/chart-layer'
import { EnterOnce } from '../core/enter-once'
import { injectMoving } from '../core/inject-moving'
import { numberAt } from '../core/utils/data'
import { xy } from '../core/utils/path'
import {
  isWholeCircle,
  middleAngle,
  onCircle,
  radiusOf,
  sliceAngles,
  slicePath,
} from '../core/utils/pie'
import { anglesBetween, anglesStayPut } from '../core/utils/tween'
import { uniqueId } from '../core/utils/unique-id'
import { MiraPieContext } from './pie-context'

/**
 * How far the slices of the datum under the pointer move out, in px.
 *
 * @internal
 */
export const MOVED_OUT = 6

/**
 * A pie in a pie chart (`MiraPieChart`): a slice for each datum with a value
 * above zero under `dataKey`, as big a share of the circle as the value's of
 * their sum, clockwise from 12 o'clock in the order of the data. A datum with
 * no value there, or zero or less, has no slice. A slice takes the color of
 * its datum's name (`MiraPieChart`'s `nameKey`): the name's own, under
 * `colorKey`, or the one the chart's palette gives it. A thin line in the
 * color behind the chart, `--mira-background`, keeps the slices apart. The
 * slices of the datum under the pointer, in every pie of the chart, move out
 * by 6px along their middle: past the edge of a pie that fills the chart,
 * into its margin, which cuts them off if it's under 6px. A slice drawn as
 * the whole pie stays where it is.
 *
 * A datum whose name the chart hides, in its `hiddenNames`, has no slice
 * either: the others close up to fill the circle. As the values change, or a
 * name is hidden or shown again, the slices move to their new angles, unless
 * the chart's `animated` is off: a hidden name's slice closes up as the
 * others open over it, and one shown again opens out of nothing. As the pie
 * comes into the chart, on the first render, as it's added, or as its first
 * slices come after none, it sweeps in from 12 o'clock round: its slices
 * show where they go, and nothing past the sweep. The sweep takes the
 * chart's `--mira-animation-duration`, as its moves do; and none at all,
 * the pie showing at once, with `animated` off or for a reader who asks for
 * reduced motion.
 *
 * With an `innerRadius`, it's a donut. Pies with radii of their own make
 * rings, one around another, each cut by the values under its own key, such
 * as a year's: a datum's slices have the same color in every ring.
 *
 * @example
 * ```html
 * <mira-pie-chart [data]="uses">
 *   <mira-pie dataKey="kwh" innerRadius="60%" />
 * </mira-pie-chart>
 * ```
 */
@Component({
  selector: 'mira-pie',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EnterOnce, MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => MiraPie) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g class="mira-pie" [attr.transform]="transform()">
        @if (slices().length) {
          <svg:mask
            [attr.id]="sweepId"
            maskUnits="userSpaceOnUse"
            [attr.x]="-sweepRadius()"
            [attr.y]="-sweepRadius()"
            [attr.width]="2 * sweepRadius()"
            [attr.height]="2 * sweepRadius()"
          >
            <svg:circle
              class="mira-pie-sweep"
              miraEnterOnce
              #sweep="miraEnterOnce"
              [attr.r]="sweepRadius() / 2"
              [attr.stroke-width]="sweepRadius()"
              fill="none"
              stroke="#fff"
              pathLength="1"
              stroke-dasharray="1 1"
              transform="rotate(-90)"
            />
          </svg:mask>
          <svg:g [attr.mask]="sweep.entered() ? null : 'url(#' + sweepId + ')'">
            @for (slice of slices(); track slice.index) {
              <svg:path
                class="mira-pie-slice"
                [attr.d]="slice.path"
                [attr.fill]="slice.color"
                [attr.transform]="slice.index === active() ? slice.out : null"
              />
            }
          </svg:g>
        }
      </svg:g>
    </ng-template>
  `,
  styles: `
    /* Round where the line meets itself at the middle, so its corner keeps
       within a thin slice. */
    .mira-pie-slice {
      stroke: var(--_mira-background);
      stroke-width: 1px;
      stroke-linejoin: round;
    }

    /* The pie coming in: its mask, a circle as thick as the pie reaches,
       drawn dash by dash from 12 o'clock round. Drawn, it shows the pie
       whole, the slices moved out under the pointer and their lines too. */
    .mira-pie-sweep.mira-entering {
      animation: mira-pie-sweep var(--_mira-animation-duration) ease-in-out;
    }

    @keyframes mira-pie-sweep {
      from {
        stroke-dashoffset: 1;
      }
    }
  `,
})
export class MiraPie extends MiraChartLayer {
  /** The key of the values to cut the pie by. */
  readonly dataKey = input.required<string>()

  /**
   * What the tooltip calls the pie's values, in its row for them. Unset, it
   * calls them by the pie's `dataKey`.
   */
  readonly name = input<string>()

  /**
   * Writes the pie's values as text in the tooltip: `(value) => string`.
   * Unset, they're numbers in the app's locale, with three decimals at most,
   * or below 1, three digits of their own.
   */
  readonly valueFormat = input<(value: number) => string>()

  /**
   * How far the slices reach from the center: in px, as a number or as text
   * such as `"120"`, or as a share of the chart's `radius`, the largest that
   * fits, as text such as `"80%"`. All of it when unset or null, and a value
   * that isn't a radius, such as `"auto"`, counts as none; one below zero
   * counts as zero.
   */
  readonly outerRadius = input<number | string | null>()

  /**
   * The radius of the hole in the middle, which makes the pie a donut, as
   * `outerRadius` takes it: `"60%"`, say. None when unset or null. Whichever
   * of the two radii is bigger is the outer edge.
   */
  readonly innerRadius = input<number | string | null>()

  /** What the pie is called: its `name`, or its `dataKey` without one. */
  readonly displayName = computed(() => this.name() ?? this.dataKey())

  /**
   * Each datum's slice, as its angles where the values put it, or null where
   * it has none: where the slices go as the chart moves them there, and
   * where the pointer finds them, while they're on their way too.
   *
   * @internal
   */
  readonly angles = computed(() => sliceAngles(this.#values()))

  /**
   * How far the pie's slices reach from its center, in px: its outer edge,
   * with the slices at rest.
   *
   * @internal
   */
  readonly reach = computed(() => this.#radii().outer)

  // Each slice the pie draws, as the chart moves it to its angles, a hidden
  // name's too as it closes up: with its datum's index, its path around the
  // pie's center, its color, and where it moves as its datum is under the
  // pointer: out along its middle, unless it's drawn as the whole pie, which
  // would only move off its center.
  protected readonly slices = computed(() => {
    const { inner, outer } = this.#radii()
    const colors = this.#chart.colors()

    return this.#moving().flatMap((slice, index) =>
      slice === null
        ? []
        : {
            index,
            path: slicePath(inner, outer, slice),
            color: colors[index],
            out: isWholeCircle(outer, slice)
              ? null
              : `translate(${xy(onCircle(MOVED_OUT, middleAngle(slice)))})`,
          },
    )
  })

  // The index of the datum under the pointer, in whichever pie.
  protected readonly active = computed(() => this.#chart.activeIndex())

  // How far the mask the pie sweeps in by reaches from its center: past the
  // slices moved out under the pointer, and the line around them.
  protected readonly sweepRadius = computed(() => this.reach() + MOVED_OUT + 1)

  // The id of that mask, the pie's own.
  protected readonly sweepId = uniqueId('pie-sweep')

  // Where the pie's center goes in the svg.
  protected readonly transform = computed(() => {
    const { x, y } = this.#chart.center()

    return `translate(${x},${y})`
  })

  readonly #chart = inject(MiraPieContext)

  // Each datum's value under the pie's key, as a number to plot, or null:
  // none for a datum whose name is hidden.
  readonly #values = computed(() => {
    const names = this.#chart.names()
    const hidden = new Set(this.#chart.hiddenNames())

    return this.#chart
      .data()
      .map((datum, index) =>
        hidden.has(names[index]) ? null : numberAt(datum, this.dataKey()),
      )
  })

  // Where the slices go: their angles, as a new list each time the slices of
  // any pie of the chart change, or a pie comes or goes. The chart starts a
  // move for them all then, and each pie starts it from where it's drawn:
  // one whose slices go where they are stays put, and one on its way goes on
  // from there, rather than make its last move again.
  readonly #target = computed(() => {
    this.#chart.pies().forEach((pie) => pie.angles())

    return [...this.angles()]
  })

  // The slices as the chart moves them to their angles, from where they were
  // drawn as the chart's move started.
  readonly #moving = injectMoving(
    this.#target,
    this.#chart.animationProgress,
    anglesBetween,
    anglesStayPut,
  )

  // The radii in px, none below zero, the smaller one inside whichever way
  // round they're given: the hole's, and how far the slices reach.
  readonly #radii = computed(() => {
    const room = this.#chart.radius()
    const inner = Math.max(0, radiusOf(this.innerRadius(), room) ?? 0)
    const outer = Math.max(0, radiusOf(this.outerRadius(), room) ?? room)

    return { inner: Math.min(inner, outer), outer: Math.max(inner, outer) }
  })

  /**
   * The datum's value, where it has a slice: the one the slice stands for.
   * Null where it has none.
   *
   * @internal
   */
  sliceValue(index: number): number | null {
    return this.angles()[index] ? this.#values()[index] : null
  }

  /**
   * The datum whose slice is at `angle`, in radians clockwise from 12
   * o'clock, from 0 up to the whole circle, `distance` px from the pie's
   * center, where the slice is at rest, and goes as the chart moves it; and
   * the middle of that slice there: its angle, and its point in px within
   * the chart's svg, half-way out from the hole to the edge. Null where
   * there's none, in the hole too.
   *
   * @internal
   */
  sliceAt(
    angle: number,
    distance: number,
  ): {
    readonly index: number
    readonly angle: number
    readonly x: number
    readonly y: number
  } | null {
    const { inner, outer } = this.#radii()

    if (distance < inner || distance > outer) return null

    const angles = this.angles()
    const index = angles.findIndex(
      (slice) => slice !== null && angle >= slice.start && angle < slice.end,
    )
    const slice = angles[index]

    if (!slice) return null

    const center = this.#chart.center()
    const middle = middleAngle(slice)
    const point = onCircle((inner + outer) / 2, middle)

    return {
      index,
      angle: middle,
      x: center.x + point.x,
      y: center.y + point.y,
    }
  }
}
