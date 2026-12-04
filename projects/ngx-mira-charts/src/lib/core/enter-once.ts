import {
  Directive,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core'

/**
 * Lets an element play the animation its CSS gives it under the
 * `mira-entering` class once, as it comes into the chart: from when it's
 * ready, as a series' first points come, until it has played. Then the class
 * goes, and the animation with it, for good: left on, it would play anew for
 * a longer duration later, or as the element is moved in the svg, and the
 * page would work its style out again for it on every change. Each new
 * element plays it, as a datum's bar that comes back after it had gone.
 *
 * An element of a page drawn on the server, whose animation started as the
 * page was first painted, has entered as the app takes the page over if its
 * animation has ended by then: the end came while nothing listened. One in a
 * part of the page that isn't displayed waits to play it, as the browser
 * does.
 *
 * @internal
 */
@Directive({
  selector: '[miraEnterOnce]',
  exportAs: 'miraEnterOnce',
  host: {
    '[class.mira-entering]': 'ready() && !entered()',
    '(animationend)': 'end($event)',
  },
})
export class EnterOnce {
  /**
   * Whether the element has something to show, and comes in: as its series
   * has its first points. Ready by default, with a bare `miraEnterOnce`.
   */
  readonly ready = input(true, {
    alias: 'miraEnterOnce',
    transform: booleanAttribute,
  })

  /** Whether the element has played its animation. */
  readonly entered = computed(() => this.#entered())

  readonly #entered = signal(false)

  constructor() {
    const element = inject<ElementRef<Element>>(ElementRef).nativeElement

    // An element the app makes in a view of its own, as a series does in its
    // layer's template or a list's row, goes on the page once made, with its
    // view: one on the page already comes from the server, as the app takes
    // the page over. Once drawn, where nothing plays on it any more, no end
    // will come. Its class is no sign: Angular writes an element's own
    // classes anew as it takes it over. At the top of a component's own view,
    // an element the app makes is on the page as made too: it finds its
    // animation playing, or none with no time for it, and waits or has
    // entered all the same, for one more read of what plays.
    if (element.isConnected) {
      afterNextRender(() => {
        if (
          this.ready() &&
          element.checkVisibility?.() !== false &&
          !playsOn(element)
        ) {
          this.#entered.set(true)
        }
      })
    }
  }

  // Its own animation's end, not one that bubbles up from inside it.
  protected end(event: Event): void {
    if (event.target === event.currentTarget) this.#entered.set(true)
  }
}

// The elements a CSS animation of the page plays on, as an entering is one,
// not a transition or an animation of a script's: read once for all of a
// render's elements, since an element's own `getAnimations()` brings every
// animation of the page up to date, which takes the browser long with many
// of them, as with every bar of a big chart.
let animated: WeakSet<Element> | null = null

function playsOn(element: Element): boolean {
  const page = element.ownerDocument

  // Where the page has no animations at all, as in jsdom, nothing plays.
  if (typeof page.getAnimations !== 'function') return false

  if (animated === null) {
    animated = new WeakSet(
      page
        .getAnimations()
        .flatMap((animation) =>
          animation instanceof CSSAnimation &&
          animation.effect instanceof KeyframeEffect &&
          animation.effect.target
            ? [animation.effect.target]
            : [],
        ),
    )
    // Read anew after this render: what plays changes.
    queueMicrotask(() => (animated = null))
  }

  return animated.has(element)
}
