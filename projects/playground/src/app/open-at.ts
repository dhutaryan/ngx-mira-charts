import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  inject,
  input,
} from '@angular/core'

/**
 * Keeps the tooltip of the chart it's on open, so a page shows it without a
 * pointer: it points at a place in the chart, a share of its width and its
 * height from its top left corner, and again once the pointer has left.
 */
@Directive({ selector: '[appOpenAt]' })
export class OpenAt {
  /** The place to point at: `[0.5, 0.5]` is the middle of the chart. */
  readonly appOpenAt = input.required<readonly [x: number, y: number]>()

  readonly #chart = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement

  constructor() {
    const destroyRef = inject(DestroyRef)

    afterNextRender(() => {
      const svg = this.#chart.querySelector('svg')

      if (!svg) return

      const open = (): void => this.#pointAt(svg)
      const observer = new ResizeObserver(open)

      observer.observe(svg)
      svg.addEventListener('pointerleave', open)
      destroyRef.onDestroy(() => observer.disconnect())
    })
  }

  #pointAt(svg: SVGSVGElement): void {
    const [x, y] = this.appOpenAt()
    const { left, top, width, height } = svg.getBoundingClientRect()

    svg.dispatchEvent(
      new PointerEvent('pointermove', {
        clientX: left + x * width,
        clientY: top + y * height,
      }),
    )
  }
}
