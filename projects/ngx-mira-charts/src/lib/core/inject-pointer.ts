import {
  DestroyRef,
  ElementRef,
  type Signal,
  afterNextRender,
  afterRenderEffect,
  assertInInjectionContext,
  inject,
  signal,
} from '@angular/core'

import type { ChartSize } from './types'
import type { Point } from './utils/path'

/**
 * Where the pointer is over a chart's `svg`, in the svg's own px, and while
 * it's not over it, the mark: where a finger or a pen last lifted, to be read
 * with it out of the way. The mark goes on a tap outside the chart, as a mouse
 * comes, and as the chart is drawn at another `size`, where something else is
 * there; a scroll or a pinch that starts on the chart leaves it. Null without
 * either. It must run in the chart's injection context, as in a field
 * initializer.
 *
 * @internal
 */
export function injectPointer(
  svg: Signal<ElementRef<SVGSVGElement>>,
  size: Signal<ChartSize>,
): Signal<Point | null> {
  assertInInjectionContext(injectPointer)

  const chartElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  const destroyRef = inject(DestroyRef)
  const pointer = signal<Point | null>(null)

  // Where the pointer is on the page, while it's over the svg: the svg can
  // resize under a pointer that stays put.
  let client: (Point & { readonly isFinger: boolean }) | null = null
  // Where a finger or a pen lifted, in the svg's px.
  let mark: Point | null = null

  const update = (): void =>
    pointer.set(client ? inSvg(svg().nativeElement, client) : mark)

  // In the browser only: on the server there's no pointer.
  afterNextRender(() => {
    const svgElement = svg().nativeElement
    // Listened to outside the template, where every event would check the
    // chart again: here, a pointer moving about the same datum re-runs no
    // template, as the active index doesn't change.
    const listening = new AbortController()
    const options = { signal: listening.signal }
    // On the event's way down to what it's for: a part of the chart reads
    // where it is in a handler of its own, and can't keep it from the chart.
    const capturing = { ...options, capture: true }

    const track = (event: PointerEvent): void => {
      if (event.pointerType === 'mouse') mark = null

      client = {
        x: event.clientX,
        y: event.clientY,
        isFinger: event.pointerType === 'touch',
      }
      update()
    }
    const press = (event: PointerEvent): void => {
      // The last finger's lift went untold, as in iOS Safari with some text
      // selected on the page.
      if (event.isPrimary && client?.isFinger) mark = pointer()

      track(event)
    }
    const lift = (event: PointerEvent): void => {
      // Again: in a closed shadow root, `tapOutside` has just taken this for a
      // tap outside, as the page isn't told of the chart in it.
      track(event)

      if (event.pointerType !== 'mouse') mark = pointer()
    }
    // A mouse or a pen moves off the svg, a finger lifts, or the browser takes
    // it over to scroll the page or to zoom it.
    const leave = (): void => {
      client = null
      update()
    }
    // The browser tells of no `pointerup` as a scroll starts outside the chart:
    // it cancels that finger.
    const tapOutside = (event: PointerEvent): void => {
      if (event.composedPath().includes(chartElement)) return

      mark = null
      leave()
    }

    svgElement.addEventListener('pointermove', track, capturing)
    svgElement.addEventListener('pointerdown', press, capturing)
    svgElement.addEventListener('pointerup', lift, capturing)
    // Not capturing: it would come for each part of the chart it leaves, too.
    svgElement.addEventListener('pointerleave', leave, options)
    chartElement.ownerDocument.addEventListener(
      'pointerup',
      tapOutside,
      capturing,
    )
    destroyRef.onDestroy(() => listening.abort())
  })

  // Once the chart is drawn at another size: before that, the svg can still be
  // scaled down to its container.
  afterRenderEffect(() => {
    size()
    mark = null
    update()
  })

  return pointer.asReadonly()
}

// A point on the page, in the svg's own px, whatever scales the svg there.
function inSvg(svg: SVGSVGElement, client: Point): Point | null {
  const matrix = svg.getScreenCTM()

  if (!matrix) return null

  const { x, y } = new DOMPoint(client.x, client.y).matrixTransform(
    matrix.inverse(),
  )

  return { x, y }
}
