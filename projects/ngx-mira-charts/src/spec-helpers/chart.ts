import {
  type AbstractType,
  Component,
  type DebugElement,
  type Type,
  provideZonelessChangeDetection,
} from '@angular/core'
import { type ComponentFixture, TestBed } from '@angular/core/testing'

import {
  MiraArea,
  MiraAreaChart,
  MiraBar,
  MiraBarChart,
  MiraCartesianChart,
  MiraCartesianContext,
  MiraCartesianGrid,
  MiraCursor,
  MiraLegend,
  MiraLegendItemContent,
  MiraLine,
  MiraLineChart,
  MiraPie,
  MiraPieChart,
  MiraPieContext,
  MiraTooltip,
  MiraTooltipContent,
  MiraXAxis,
  MiraYAxis,
} from '../public-api'

// Every part an app can put in its markup.
const PARTS = [
  MiraArea,
  MiraAreaChart,
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraLegend,
  MiraLegendItemContent,
  MiraLine,
  MiraLineChart,
  MiraPie,
  MiraPieChart,
  MiraTooltip,
  MiraTooltipContent,
  MiraXAxis,
  MiraYAxis,
]

/** Markup rendered with a chart in it, and the chart's svg. */
export type Rendered = {
  readonly fixture: ComponentFixture<unknown>
  /** The svg of the first chart in the markup of the kind rendered. */
  readonly svg: SVGSVGElement
}

/** Markup rendered with a chart with an x and a y axis in it, and the chart. */
export type RenderedChart = Rendered & {
  /** The first such chart in the markup, as a part of your own injects it. */
  readonly chart: MiraCartesianContext
}

/** Markup rendered with a pie chart in it, and the chart. */
export type RenderedPieChart = Rendered & {
  /** The first pie chart in the markup, as a part of your own injects it. */
  readonly chart: MiraPieContext
}

/**
 * Renders `template`, markup with a chart with an x and a y axis in it as an
 * app writes it, and waits until the chart is drawn at its size, its
 * container's included. It runs without zone.js, which the workspace doesn't
 * load, in a host that imports every part of the library, and `imports`,
 * such as a layer of your own. The host carries `fields` for the markup to
 * read: pass a signal for a value the spec changes later, and read it as
 * `data()`. The host sets `--mira-animation-duration` to `0s`: a chart in it
 * draws a change at once, unless the markup sets a duration of its own.
 *
 * Once per spec: TestBed takes no configuration after its first render.
 * Providers a spec needs, such as `LOCALE_ID`, go to
 * `TestBed.configureTestingModule()` before it.
 */
export function renderChart(
  template: string,
  fields: object = {},
  imports: ReadonlyArray<Type<unknown>> = [],
): Promise<RenderedChart> {
  return render(
    template,
    fields,
    imports,
    MiraCartesianChart,
    MiraCartesianContext,
  )
}

/**
 * Renders `template`, markup with a pie chart in it, as `renderChart` does.
 */
export function renderPieChart(
  template: string,
  fields: object = {},
  imports: ReadonlyArray<Type<unknown>> = [],
): Promise<RenderedPieChart> {
  return render(template, fields, imports, MiraPieChart, MiraPieContext)
}

// Renders the markup, finds the first chart of `kind` in it, and the context
// it provides itself under, and waits until it's drawn at its size.
async function render<C>(
  template: string,
  fields: object,
  imports: ReadonlyArray<Type<unknown>>,
  kind: AbstractType<unknown>,
  context: AbstractType<C>,
): Promise<Rendered & { readonly chart: C }> {
  const { fixture, element } = createChart(template, fields, imports, kind)
  const rendered = {
    fixture,
    chart: element.injector.get(context),
    svg: element.nativeElement.querySelector('svg'),
  }

  await nextFrame(rendered)
  scrollToTop(rendered)

  return rendered
}

// Creates the markup's host, and finds the first chart of `kind` in it.
function createChart(
  template: string,
  fields: object,
  imports: ReadonlyArray<Type<unknown>>,
  kind: AbstractType<unknown>,
): { fixture: ComponentFixture<unknown>; element: DebugElement } {
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection()],
  })

  // The markup comes in as an override: a decorator takes only a template
  // the compiler can read as it builds.
  @Component({ template: '' })
  class Host {
    constructor() {
      Object.assign(this, fields)
    }
  }

  TestBed.overrideComponent(Host, {
    set: { imports: [...PARTS, ...imports], template },
  })

  const fixture = TestBed.createComponent(Host)

  // No animations, so a spec sees a change drawn at once. A spec of them
  // sets the duration on the chart, or on an element inside the host.
  fixture.nativeElement.style.setProperty('--mira-animation-duration', '0s')

  // Its host element comes before what's in it, so the first match is the
  // chart itself.
  const element = fixture.debugElement.query(
    (debug) => debug.componentInstance instanceof kind,
  )

  if (!element) throw new Error(`The markup has no ${kind.name} in it.`)

  return { fixture, element }
}

// Scrolls the markup to the top of the view, which is about 400px tall. The
// runner's report above it grows a row of dots every few dozen specs: late
// in a run, it would push a chart off the bottom of the view, where nothing
// gets the pointer.
function scrollToTop({ fixture }: Rendered): void {
  fixture.nativeElement.scrollIntoView()
}

/**
 * Waits for the browser to lay the page out and for the chart to follow. A
 * chart takes its container's size from a ResizeObserver, which reports after
 * layout, and `whenStable()` doesn't wait for it.
 */
export async function nextFrame({ fixture }: Rendered): Promise<void> {
  // What's pending first, so the frame lays it out.
  await fixture.whenStable()
  // The observer reports in the frame, after its animation callbacks.
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(
      () =>
        reject(
          new Error(
            'No frame came within a second: a browser window that is ' +
              'minimized or covered draws none.',
          ),
        ),
      1000,
    )

    requestAnimationFrame(() =>
      setTimeout(() => {
        clearTimeout(timeout)
        resolve()
      }),
    )
  })
  await fixture.whenStable()
}

/**
 * Pauses the chart's move, the animation it plays as its series move to new
 * places, `time` ms into it, or ends it with `'end'`, and waits for the
 * chart to draw that frame. With its default easing, the series are half way
 * at half the duration.
 */
export async function moveTo(
  rendered: Rendered,
  time: number | 'end',
): Promise<void> {
  const [animation] = chartElementOf(rendered).getAnimations()

  if (!animation) throw new Error('The chart is not moving.')

  if (time === 'end') {
    animation.finish()
  } else {
    animation.pause()
    animation.currentTime = time
  }

  await nextFrame(rendered)
}

/** The element of the chart itself, around its svg. */
export function chartElementOf({ svg }: Rendered): HTMLElement {
  const element = svg.closest('.mira-chart')?.parentElement

  if (!element) throw new Error('The svg is not in a chart.')

  return element
}

/** What points at the page: a mouse, a finger or a pen. */
export type PointerKind = 'mouse' | 'touch' | 'pen'

/**
 * Puts the pointer at `(x, y)` in the svg's px, as a `pointermove` there, and
 * waits for the chart to follow. The event goes where the browser would send
 * it, to whatever is on top at that point, and bubbles: a chart that lets
 * something cover its svg doesn't see it. A `pointerdown` puts it there as a
 * press does. The pointer is a mouse, unless `kind` says otherwise.
 */
export async function pointAt(
  rendered: Rendered,
  x: number,
  y: number,
  type: 'pointermove' | 'pointerdown' = 'pointermove',
  kind: PointerKind = 'mouse',
): Promise<void> {
  dispatchPointer(rendered, x, y, type, kind)
  await rendered.fixture.whenStable()
}

/**
 * Sends the event `pointAt` sends, and returns at once: for a spec that runs
 * `TestBed.tick()` itself, to look at the page before the next frame, as it
 * will be painted.
 */
export function dispatchPointer(
  { svg }: Rendered,
  x: number,
  y: number,
  type: 'pointermove' | 'pointerdown' = 'pointermove',
  kind: PointerKind = 'mouse',
): void {
  const client = clientOf(svg, x, y)
  const target = document.elementFromPoint(client.x, client.y)

  if (!target) {
    throw new Error(
      `(${x}, ${y}) is off the page, where nothing gets the pointer.`,
    )
  }

  sendPointer(target, type, kind, client)
}

/**
 * Presses at the first of `path`, points in the svg's px, moves through the
 * others and lets go at the last, as a mouse, a finger or a pen does, and
 * waits for the chart to follow. A finger leaves the svg as it lifts; a pen
 * hovers over it, before it presses and after it lifts, and then leaves; and a
 * mouse stays over it. A path of one point is a click or a tap.
 * With `'pointercancel'`, the browser takes the finger over instead, as it
 * does to scroll the page.
 */
export async function drag(
  { fixture, svg }: Rendered,
  path: ReadonlyArray<readonly [x: number, y: number]>,
  kind: PointerKind = 'touch',
  end: 'pointerup' | 'pointercancel' = 'pointerup',
): Promise<void> {
  const [start, ...rest] = path.map(([x, y]) => clientOf(svg, x, y))
  // What's under the press gets them all, as it does from a finger, wherever
  // it goes. In a shadow root, the page has only the element it's on there.
  const root = svg.getRootNode() as Document | ShadowRoot
  const target = root.elementFromPoint(start.x, start.y)

  if (!target) throw new Error('The drag starts off the page.')

  // Where it lifts; a cancel tells no place.
  const last = end === 'pointerup' ? (rest[rest.length - 1] ?? start) : NOWHERE

  if (kind === 'pen') sendPointer(target, 'pointermove', kind, start)

  sendPointer(target, 'pointerdown', kind, start)
  rest.forEach((point) => sendPointer(target, 'pointermove', kind, point))
  sendPointer(target, end, kind, last)

  if (kind === 'pen' && end === 'pointerup') {
    sendPointer(target, 'pointermove', kind, last)
  }

  if (kind !== 'mouse') sendPointer(svg, 'pointerleave', kind, last)

  await fixture.whenStable()
}

/**
 * Puts two fingers down at points in the svg's px, or the first of them off
 * the chart with null, and the browser takes them over to zoom the page.
 */
export async function pinch(
  { fixture, svg }: Rendered,
  first: readonly [x: number, y: number] | null,
  second: readonly [x: number, y: number],
): Promise<void> {
  if (first) sendPointer(svg, 'pointerdown', 'touch', clientOf(svg, ...first))

  sendPointer(svg, 'pointerdown', 'touch', clientOf(svg, ...second), false)

  for (const isPrimary of first ? [true, false] : [false]) {
    sendPointer(svg, 'pointercancel', 'touch', NOWHERE, isPrimary)
    sendPointer(svg, 'pointerleave', 'touch', NOWHERE, isPrimary)
  }

  await fixture.whenStable()
}

/**
 * Taps `element`, a part of the page around the chart or in it, or with
 * `'pointercancel'`, starts to scroll the page from it.
 */
export async function tap(
  { fixture }: Rendered,
  element: Element,
  end: 'pointerup' | 'pointercancel' = 'pointerup',
): Promise<void> {
  sendPointer(element, 'pointerdown', 'touch')
  sendPointer(element, end, 'touch')
  await fixture.whenStable()
}

// Where an event that tells no place of its own puts the pointer.
const NOWHERE = { x: 0, y: 0 }

/**
 * Sends `element` a pointer event as the browser does: all of them bubble,
 * but for a `pointerleave`, and they come out of a shadow root around it. The
 * second finger of two isn't primary.
 */
export function sendPointer(
  element: Element,
  type: string,
  kind: PointerKind,
  { x, y }: { readonly x: number; readonly y: number } = NOWHERE,
  isPrimary = true,
): void {
  const goesUp = type !== 'pointerleave'

  element.dispatchEvent(
    new PointerEvent(type, {
      clientX: x,
      clientY: y,
      bubbles: goesUp,
      composed: goesUp,
      pointerType: kind,
      isPrimary,
    }),
  )
}

/**
 * What the page shows on top at `(x, y)` in the svg's px: the element a
 * click there would land on, or null off the page.
 */
export function shapeAt(
  { svg }: Rendered,
  x: number,
  y: number,
): Element | null {
  const client = clientOf(svg, x, y)

  return document.elementFromPoint(client.x, client.y)
}

/**
 * Whether the svg paints `element` over `other`: it paints its shapes in the
 * order they come in it, a later one over an earlier one, whatever lets the
 * pointer through. Compare two shapes: a shape comes after a group around it
 * too.
 */
export function paintsOver(element: Element, other: Element): boolean {
  return (
    (element.compareDocumentPosition(other) &
      Node.DOCUMENT_POSITION_PRECEDING) !==
    0
  )
}

// A point of the svg, in its px, on the page.
function clientOf(svg: SVGSVGElement, x: number, y: number): DOMPoint {
  const matrix = svg.getScreenCTM()

  if (!matrix) throw new Error('The svg is not rendered.')

  return new DOMPoint(x, y).matrixTransform(matrix)
}

/** The legend in the markup, the first one. */
export function legendOf({ fixture }: Rendered): HTMLElement {
  const legend = fixture.nativeElement.querySelector('mira-legend')

  if (!legend) throw new Error('There is no legend.')

  return legend
}

/**
 * What each item of the legend shows: its name, its icon and the icon's
 * color, and whether what it stands for is hidden.
 */
export function itemsOf(legend: HTMLElement): Array<{
  name: string | undefined
  icon: string | null | undefined
  color: string
  hidden: boolean
}> {
  return Array.from(legend.querySelectorAll('li'), (item) => {
    const icon = item.querySelector('.mira-legend-icon')

    return {
      name: item.querySelector('.mira-legend-name')?.textContent?.trim(),
      icon: icon?.getAttribute('data-icon'),
      color: icon ? getComputedStyle(icon).color : '',
      hidden: item.hasAttribute('data-hidden'),
    }
  })
}

/**
 * Clicks the middle of `element`, as the browser would: the click goes to
 * whatever is on top there, and bubbles.
 */
export function clickOn(element: Element): void {
  const { left, top, width, height } = element.getBoundingClientRect()
  const x = left + width / 2
  const y = top + height / 2
  const target = document.elementFromPoint(x, y)

  if (!target) throw new Error(`(${x}, ${y}) is off the page.`)

  target.dispatchEvent(
    new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }),
  )
}

/**
 * The room the tooltip's box leaves between itself and what it goes beside,
 * the datum, the pointer or a pie, as tooltip.ts sets it.
 */
export const TOOLTIP_GAP = 12

/** The tooltip's box, while it shows. */
export function tooltipFrameOf({ fixture }: Rendered): HTMLElement | null {
  return fixture.nativeElement.querySelector('.mira-tooltip-frame')
}

/** The tooltip's box, which has to show. */
export function shownTooltip(rendered: Rendered): HTMLElement {
  const frame = tooltipFrameOf(rendered)

  if (!frame) throw new Error('The tooltip is not showing.')

  return frame
}

/** Where the tooltip's box is, in the svg's px, and how big. */
export function placeOf(frame: HTMLElement): {
  left: number
  top: number
  width: number
  height: number
} {
  return {
    left: parseFloat(frame.style.left),
    top: parseFloat(frame.style.top),
    width: frame.offsetWidth,
    height: frame.offsetHeight,
  }
}

/**
 * The point `distance` px from the middle of a pie chart 220px square, at
 * `degrees` clockwise from 12 o'clock.
 */
export function aroundPie(degrees: number, distance: number): [number, number] {
  const angle = (degrees * Math.PI) / 180

  return [110 + distance * Math.sin(angle), 110 - distance * Math.cos(angle)]
}

/** Takes the mouse off the svg, and waits for the chart to follow. */
export async function leave({ fixture, svg }: Rendered): Promise<void> {
  sendPointer(svg, 'pointerleave', 'mouse')
  await fixture.whenStable()
}

/**
 * The computed style of the first element under `root` that matches
 * `selector`, such as a color the chart's theme sets.
 */
export function styleOf(root: Element, selector: string): CSSStyleDeclaration {
  const element = root.querySelector(selector)

  if (!element) throw new Error(`Nothing matches ${selector}.`)

  return getComputedStyle(element)
}

/** Where `transform="translate(x,y)"` moves an element, as numbers. */
export function translation(element: Element): { x: number; y: number } {
  const transform = element.getAttribute('transform') ?? ''
  const match = /^translate\(([^,]+),([^)]+)\)$/.exec(transform)

  if (!match) throw new Error(`Not a translate(x,y): "${transform}".`)

  return { x: Number(match[1]), y: Number(match[2]) }
}

/** The attributes `names` of `element`, as numbers. */
export function numbersOf(element: Element | null, names: string[]): number[] {
  return names.map((name) => Number(element?.getAttribute(name)))
}

/**
 * Has the axes measure each character of a label as 10px wide, as they
 * measure text in the browser, so a spec's labels take the same room on any
 * machine, whatever fonts it has.
 */
export function measureTenEach(): void {
  spyOn(CanvasRenderingContext2D.prototype, 'measureText').and.callFake(
    (text: string) => ({ width: text.length * 10 }) as TextMetrics,
  )
}

/** The values of a scale's ticks. */
export function tickValues(ticks: ReadonlyArray<{ value: number }>): number[] {
  return ticks.map((tick) => tick.value)
}
