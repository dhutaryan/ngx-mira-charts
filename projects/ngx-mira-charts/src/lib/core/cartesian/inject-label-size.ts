import { isPlatformBrowser } from '@angular/common'
import {
  DestroyRef,
  type ElementRef,
  PLATFORM_ID,
  type Signal,
  afterNextRender,
  afterRenderEffect,
  assertInInjectionContext,
  computed,
  inject,
  signal,
} from '@angular/core'

import {
  type TextStyle,
  sameTextStyle,
  textStyleOf,
  textWidthIn,
} from '../utils/text'
import { AXIS_FONT_SIZE } from './cartesian-context'

// About how wide a character of a label is, as a share of the font's size,
// where nothing can measure it, as on the server: an average letter of a sans
// serif.
const CHARACTER_WIDTH = 0.6

/**
 * How much room an axis' labels take, in px, as it draws them.
 *
 * @internal
 */
export type LabelSize = {
  /** How wide a text is, in a line. */
  readonly width: (text: string) => number
  /** How tall a line of text is: the size of its font. */
  readonly height: number
}

/**
 * Measures the room an axis' labels take, from `axis`, the axis as drawn, and
 * `labels`, its labels in the order of its ticks: once the browser has styled
 * them, in the style the page gives the first label, or the axis itself
 * without one, and again as the page restyles them. Until then, as on the
 * server, and where the page can't measure text, as a test's jsdom can't, a
 * text by the number of its characters, in the axes' own font size. It must
 * run in the axis' injection context, as in a field initializer.
 *
 * @internal
 */
export function injectLabelSize(
  axis: Signal<ElementRef<SVGGElement> | undefined>,
  labels: Signal<ReadonlyArray<ElementRef<SVGTextElement>>>,
): Signal<LabelSize> {
  assertInInjectionContext(injectLabelSize)

  // How the axis draws its labels, as the browser last styled them; null
  // before it has, as on the server.
  const labelStyle = signal<TextStyle | null>(null, { equal: sameTextStyle })

  // How many times the axis has changed size on the page since it came: as
  // its labels changed, in another style, or in the same one with a web font
  // that arrived, which makes the same text wider or narrower, or as the plot
  // did. Each time, its labels are measured again: the scales built by them
  // stay as they were, unless something changed.
  const restyles = signal(0)

  // How the page draws the axis' labels: as it draws the first one, which
  // takes the rules the page gives text too, or the axis itself without one.
  const styleOnPage = (): TextStyle | null => {
    const element = labels().at(0)?.nativeElement ?? axis()?.nativeElement

    return element ? textStyleOf(element) : null
  }

  const labelSize = computed<LabelSize>(() => {
    const style = labelStyle()

    restyles()

    return {
      width:
        (style === null ? null : textWidthIn(style)) ??
        ((text) => text.length * AXIS_FONT_SIZE * CHARACTER_WIDTH),
      height: style?.size ?? AXIS_FONT_SIZE,
    }
  })

  // On the server, nothing styles the axis: its labels are estimated.
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return labelSize

  const destroyRef = inject(DestroyRef)

  // The axis takes its labels' style once the browser has drawn them, and as
  // other labels come, before the page is painted.
  afterRenderEffect({
    earlyRead: () => styleOnPage(),
    write: (style) => labelStyle.set(style()),
  })

  // And again whenever the labels change size on their own, as when a font
  // loads or the page's style changes: then the plot follows a frame later.
  afterNextRender(() => {
    const element = axis()?.nativeElement

    if (!element) return

    const observer = new ResizeObserver(() => {
      labelStyle.set(styleOnPage())
      restyles.update((count) => count + 1)
    })

    observer.observe(element)
    destroyRef.onDestroy(() => observer.disconnect())
  })

  return labelSize
}
