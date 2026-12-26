import {
  Component,
  ViewEncapsulation,
  type WritableSignal,
  forwardRef,
  inject,
  signal,
} from '@angular/core'
import { By } from '@angular/platform-browser'

import {
  type RenderedChart,
  chartElementOf,
  drag,
  leave,
  legendOf,
  nextFrame,
  pinch,
  pointAt,
  renderChart,
  sendPointer,
  tap,
} from '../../spec-helpers/chart'
import { MiraLine } from '../line-chart/line'
import { MiraLineChart } from '../line-chart/line-chart'
import { MiraCartesianContext } from './cartesian/cartesian-context'
import { MiraChartLayer, MiraLayerContent } from './chart-layer'
import { MiraLegend } from './legend'
import type { Point } from './utils/path'

const day = [{ solar: 3 }, { solar: 87 }, { solar: 40 }]

// A part of your own from 100 to 300 across the svg, to be dragged, say: it
// keeps the pointer's events to itself, and notes where the chart has the
// pointer as it gets each.
@Component({
  selector: 'app-handle',
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => Handle) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:rect
        class="app-handle"
        x="100"
        width="200"
        height="200"
        (pointerdown)="take($event)"
        (pointermove)="take($event)"
        (pointerup)="take($event)"
        (pointercancel)="take($event)"
      />
    </ng-template>
  `,
})
class Handle extends MiraChartLayer {
  readonly places: Array<Point | null> = []

  readonly #chart = inject(MiraCartesianContext)

  protected take(event: Event): void {
    event.stopPropagation()
    this.places.push(this.#chart.pointer())
  }
}

// Through a line chart, as its `pointer`. The rest of the chart's specs point
// at it with a mouse.
describe('injectPointer', () => {
  function render(): Promise<RenderedChart> {
    return renderChart(
      '<mira-line-chart [data]="day" [width]="400" [height]="200" />',
      { day },
    )
  }

  for (const kind of ['touch', 'pen'] as const) {
    it(`stays where a ${kind} lifts, on a tap and at the end of a drag`, async () => {
      const rendered = await render()

      await drag(rendered, [[195, 50]], kind)

      expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })

      await drag(
        rendered,
        [
          [195, 50],
          [300, 60],
          [370, 70],
        ],
        kind,
      )

      expect(rendered.chart.pointer()).toEqual({ x: 370, y: 70 })
    })

    it(`goes as a ${kind} scrolls the page from the chart`, async () => {
      const rendered = await render()

      await drag(rendered, [[195, 50]], kind, 'pointercancel')

      expect(rendered.chart.pointer()).toBeNull()
    })
  }

  it('goes as the mouse leaves, after a click too', async () => {
    const rendered = await render()

    await drag(rendered, [[195, 50]], 'mouse')

    expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })

    await leave(rendered)

    expect(rendered.chart.pointer()).toBeNull()
  })

  // On a laptop with a touch screen. A mouse that stays put tells of nothing
  // until it moves.
  it('goes as a finger scrolls the page from a chart the mouse is on', async () => {
    const rendered = await render()

    await pointAt(rendered, 195, 50)
    await drag(rendered, [[300, 60]], 'touch', 'pointercancel')

    expect(rendered.chart.pointer()).toBeNull()
  })

  // A card with the chart in it, say.
  it('goes as the browser takes the mouse over to drag something', async () => {
    const rendered = await render()

    await pointAt(rendered, 195, 50)
    await drag(rendered, [[195, 50]], 'mouse', 'pointercancel')
    await leave(rendered)

    expect(rendered.chart.pointer()).toBeNull()
  })

  describe('where a finger has lifted', () => {
    // The chart, with a legend in it, beside something else on the page, which
    // stops the events it gets, as a menu can. Its width is its container's,
    // `width`, unless it's given its `own`.
    async function renderTapped(own?: number): Promise<
      RenderedChart & {
        outside: HTMLElement
        width: WritableSignal<number>
        own: WritableSignal<number | undefined>
      }
    > {
      const width = signal(400)
      const ownWidth = signal(own)
      const rendered = await renderChart(
        `
          <button (pointerup)="$event.stopPropagation()">Outside</button>
          <div style="height: 200px" [style.width.px]="width()">
            <mira-line-chart [data]="day" [width]="own()">
              <mira-line dataKey="solar" />
              <mira-legend />
            </mira-line-chart>
          </div>
        `,
        { width, own: ownWidth, day },
      )

      await drag(rendered, [[195, 50]])

      expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })

      return {
        ...rendered,
        width,
        own: ownWidth,
        outside: rendered.fixture.nativeElement.querySelector('button'),
      }
    }

    it('goes on a tap outside the chart', async () => {
      const rendered = await renderTapped()

      await tap(rendered, rendered.outside)

      expect(rendered.chart.pointer()).toBeNull()
    })

    it("stays on a tap on the chart's legend", async () => {
      const rendered = await renderTapped()

      await tap(rendered, legendOf(rendered).querySelector('li')!)

      expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })
    })

    it('stays as the page scrolls from outside the chart', async () => {
      const rendered = await renderTapped()

      await tap(rendered, rendered.outside, 'pointercancel')

      expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })
    })

    for (const kind of ['touch', 'pen'] as const) {
      it(`stays as a ${kind} scrolls the page from the chart`, async () => {
        const rendered = await renderTapped()

        await drag(
          rendered,
          [
            [300, 80],
            [300, 60],
          ],
          kind,
          'pointercancel',
        )

        expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })
      })
    }

    it('stays after a pinch, with both fingers on the chart or one', async () => {
      const rendered = await renderTapped()

      await pinch(rendered, [300, 60], [370, 60])

      expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })

      await pinch(rendered, null, [370, 60])

      expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })
    })

    it('goes as the chart resizes, and does not come back', async () => {
      const rendered = await renderTapped()

      for (const width of [300, 400]) {
        rendered.width.set(width)
        await nextFrame(rendered)

        expect(rendered.chart.pointer()).toBeNull()
      }
    })

    // The chart's element stays as wide as its container.
    it('goes as the chart is given another width', async () => {
      const rendered = await renderTapped(400)

      rendered.own.set(300)
      await nextFrame(rendered)

      expect(rendered.chart.pointer()).toBeNull()
    })

    it('goes for good as the chart resizes under another finger', async () => {
      const rendered = await renderTapped()

      await pointAt(rendered, 300, 60, 'pointerdown', 'touch')
      rendered.width.set(300)
      await nextFrame(rendered)
      sendPointer(rendered.svg, 'pointercancel', 'touch')
      sendPointer(rendered.svg, 'pointerleave', 'touch')

      expect(rendered.chart.pointer()).toBeNull()
    })

    it('stays as only what a chart of a set width is in resizes', async () => {
      const rendered = await renderTapped(400)

      rendered.width.set(500)
      await nextFrame(rendered)

      expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })
    })

    it('gives way to a mouse that comes, and goes with it', async () => {
      const rendered = await renderTapped()

      await pointAt(rendered, 380, 50)

      expect(rendered.chart.pointer()).toEqual({ x: 380, y: 50 })

      await leave(rendered)

      expect(rendered.chart.pointer()).toBeNull()
    })
  })

  // iOS Safari, with some text selected on the page, tells of a press and not
  // of the lift.
  describe('where a finger is not told to have lifted', () => {
    it('goes on a tap outside, and does not come back', async () => {
      const width = signal(400)
      const rendered = await renderChart(
        `
          <div style="height: 200px" [style.width.px]="width()">
            <mira-line-chart [data]="day" />
          </div>
        `,
        { width, day },
      )

      await pointAt(rendered, 195, 50, 'pointerdown', 'touch')
      await tap(rendered, document.body)

      expect(rendered.chart.pointer()).toBeNull()

      width.set(300)
      await nextFrame(rendered)

      expect(rendered.chart.pointer()).toBeNull()
    })

    it('stays as the page scrolls from the chart', async () => {
      const rendered = await render()

      await pointAt(rendered, 195, 50, 'pointerdown', 'touch')
      await drag(rendered, [[370, 80]], 'touch', 'pointercancel')

      expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })
    })
  })

  describe('on a part of your own', () => {
    async function renderHandle(): Promise<
      RenderedChart & { handle: Element; places: Array<Point | null> }
    > {
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <mira-line dataKey="solar" />
            <app-handle />
          </mira-line-chart>
        `,
        { day },
        [Handle],
      )
      const { debugElement } = rendered.fixture

      return {
        ...rendered,
        handle: rendered.svg.querySelector('.app-handle')!,
        places: debugElement.query(By.directive(Handle)).componentInstance
          .places,
      }
    }

    it("is where the event is as the part's handler gets it", async () => {
      const rendered = await renderHandle()

      await pointAt(rendered, 150, 50, 'pointerdown')
      await pointAt(rendered, 180, 60)

      expect(rendered.places).toEqual([
        { x: 150, y: 50 },
        { x: 180, y: 60 },
      ])
    })

    it('follows a finger whose events the part keeps to itself', async () => {
      const rendered = await renderHandle()

      await drag(rendered, [
        [150, 50],
        [180, 60],
      ])

      expect(rendered.chart.pointer()).toEqual({ x: 180, y: 60 })

      await drag(rendered, [[250, 80]], 'touch', 'pointercancel')

      expect(rendered.chart.pointer()).toEqual({ x: 180, y: 60 })
    })

    it('stays as it leaves the part, still over the svg', async () => {
      const rendered = await renderHandle()

      await pointAt(rendered, 150, 50)
      sendPointer(rendered.handle, 'pointerleave', 'mouse')

      expect(rendered.chart.pointer()).toEqual({ x: 150, y: 50 })
    })
  })

  // The page is told only that something in the card is tapped.
  it('stays where a finger lifts in a shadow root, and on a tap on the legend there', async () => {
    @Component({
      selector: 'app-card',
      encapsulation: ViewEncapsulation.ShadowDom,
      imports: [MiraLegend, MiraLine, MiraLineChart],
      template: `
        <mira-line-chart [data]="day" [width]="400" [height]="200">
          <mira-line dataKey="solar" />
          <mira-legend />
        </mira-line-chart>
      `,
    })
    class Card {
      readonly day = day
    }

    const rendered = await renderChart('<app-card />', {}, [Card])

    await drag(rendered, [[195, 50]])

    expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })

    await tap(rendered, chartElementOf(rendered).querySelector('li')!)

    expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })
  })

  // The page isn't told that it's the chart that is tapped, or clicked.
  it('stays where a finger lifts, or a mouse clicks, in a closed shadow root', async () => {
    const rendered = await renderChart(
      `
        <div class="card"></div>
        <mira-line-chart [data]="day" [width]="400" [height]="200" />
      `,
      { day },
    )
    const card: Element = rendered.fixture.nativeElement.querySelector('.card')

    card.attachShadow({ mode: 'closed' }).append(chartElementOf(rendered))
    await drag(rendered, [[195, 50]])

    expect(rendered.chart.pointer()).toEqual({ x: 195, y: 50 })

    await drag(rendered, [[300, 60]], 'mouse')

    expect(rendered.chart.pointer()).toEqual({ x: 300, y: 60 })
  })

  it('lets the page go once the chart is destroyed', async () => {
    const { fixture } = await render()
    const path = spyOn(Event.prototype, 'composedPath').and.callThrough()

    sendPointer(document.body, 'pointerup', 'touch')

    expect(path).toHaveBeenCalledTimes(1)

    fixture.destroy()
    sendPointer(document.body, 'pointerup', 'touch')

    expect(path).toHaveBeenCalledTimes(1)
  })
})
