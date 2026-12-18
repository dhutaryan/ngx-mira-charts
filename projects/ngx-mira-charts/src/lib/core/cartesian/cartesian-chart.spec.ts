import { PLATFORM_ID, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'

import {
  type RenderedChart,
  chartElementOf,
  leave,
  moveTo,
  nextFrame,
  pointAt,
  renderChart,
  tickValues,
} from '../../../spec-helpers/chart'
import type { MiraCartesianContext } from './cartesian-context'
import type { YAxisPosition } from './y-axis'

// The base of every chart with an x and a y axis, and what it takes from the
// base of every chart (MiraChart): its size, its svg and its content, and the
// pointer. Through the line chart.

// The svg's width and height, as it draws at them.
function sizeOf(svg: SVGSVGElement): [string | null, string | null] {
  return [svg.getAttribute('width'), svg.getAttribute('height')]
}

describe('MiraCartesianChart', () => {
  describe('size', () => {
    it('draws at its width and height', async () => {
      const { svg } = await renderChart(
        '<mira-line-chart [width]="400" [height]="200" />',
      )

      expect(sizeOf(svg)).toEqual(['400', '200'])
      expect(svg.getAttribute('viewBox')).toBe('0 0 400 200')
    })

    it('takes its width and height as attributes too', async () => {
      const { svg } = await renderChart(
        '<mira-line-chart width="400" height="200" />',
      )

      expect(sizeOf(svg)).toEqual(['400', '200'])
    })

    it('is as big as its container without them', async () => {
      const { svg } = await renderChart(`
        <div style="width: 320px; height: 160px">
          <mira-line-chart />
        </div>
      `)

      expect(sizeOf(svg)).toEqual(['320', '160'])
    })

    it("rounds its container's size down to whole px", async () => {
      const { svg } = await renderChart(`
        <div style="width: 320.5px; height: 160.5px">
          <mira-line-chart />
        </div>
      `)

      expect(sizeOf(svg)).toEqual(['320', '160'])
    })

    it('takes a width or a height that is not a number as none', async () => {
      const { svg } = await renderChart(`
        <div style="width: 320px; height: 160px">
          <mira-line-chart width="auto" height="auto" />
        </div>
      `)

      expect(sizeOf(svg)).toEqual(['320', '160'])
    })

    it('is 300px tall in a container without a height', async () => {
      const { svg } = await renderChart(`
        <div style="width: 320px">
          <mira-line-chart />
        </div>
      `)

      expect(sizeOf(svg)).toEqual(['320', '300'])
    })

    it('is as tall as its height in a taller container', async () => {
      const { fixture } = await renderChart(`
        <div style="height: 400px">
          <mira-line-chart [height]="200" />
        </div>
      `)
      const chart: HTMLElement =
        fixture.nativeElement.querySelector('mira-line-chart')

      expect(chart.getBoundingClientRect().height).toBe(200)
    })

    it('follows its container as it resizes', async () => {
      const width = signal(320)
      const rendered = await renderChart(
        `
          <div style="height: 160px" [style.width.px]="width()">
            <mira-line-chart />
          </div>
        `,
        { width },
      )

      width.set(240)
      await nextFrame(rendered)

      expect(sizeOf(rendered.svg)).toEqual(['240', '160'])
    })

    it('draws at 600 by 300 while hidden, and at its container once shown', async () => {
      const shown = signal(false)
      const rendered = await renderChart(
        `
          <div
            style="width: 320px; height: 160px"
            [style.display]="shown() ? 'block' : 'none'"
          >
            <mira-line-chart />
          </div>
        `,
        { shown },
      )

      expect(sizeOf(rendered.svg)).toEqual(['600', '300'])

      shown.set(true)
      await nextFrame(rendered)

      expect(sizeOf(rendered.svg)).toEqual(['320', '160'])
    })

    // A grid column or a flex item is, by default, no narrower than its
    // content: a chart that counted the svg it drew as its content would
    // hold it open.
    it('narrows with a grid column', async () => {
      const width = signal(400)
      const rendered = await renderChart(
        `
          <div
            style="display: grid; grid-template-columns: 1fr"
            [style.width.px]="width()"
          >
            <mira-line-chart [height]="100" />
          </div>
        `,
        { width },
      )

      width.set(240)
      await nextFrame(rendered)

      expect(sizeOf(rendered.svg)).toEqual(['240', '100'])
    })

    it('narrows with a flex item', async () => {
      const width = signal(400)
      const rendered = await renderChart(
        `
          <div style="display: flex" [style.width.px]="width()">
            <mira-line-chart style="flex: 1" [height]="100" />
          </div>
        `,
        { width },
      )

      width.set(240)
      await nextFrame(rendered)

      expect(sizeOf(rendered.svg)).toEqual(['240', '100'])
    })

    it('fills a column that centers what is in it', async () => {
      const { svg } = await renderChart(`
        <div
          style="display: flex; flex-direction: column; align-items: center; width: 320px"
        >
          <mira-line-chart [height]="100" />
        </div>
      `)

      expect(sizeOf(svg)).toEqual(['320', '100'])
    })

    it('lays out at its width in a row of charts', async () => {
      const { fixture } = await renderChart(`
        <div style="display: flex">
          <mira-line-chart [width]="240" [height]="100" />
          <mira-line-chart [width]="240" [height]="100" />
        </div>
      `)
      const [first, second] = Array.from(
        fixture.nativeElement.querySelectorAll(
          'mira-line-chart',
        ) as NodeListOf<HTMLElement>,
        (chart) => chart.getBoundingClientRect().left,
      )

      expect(second - first).toBe(240)
    })
  })

  // Every kind of chart takes the template and the styles of the base.
  for (const kind of ['line', 'area', 'bar'] as const) {
    it(`lays its content over its svg, clear for the pointer, in a ${kind} chart`, async () => {
      const { fixture, svg } = await renderChart(
        `<mira-${kind}-chart [width]="400" [height]="200" />`,
      )
      const overlay = (fixture.nativeElement as HTMLElement).querySelector(
        '.mira-chart-overlay',
      )

      if (!overlay) throw new Error('no overlay')

      const over = overlay.getBoundingClientRect()
      const under = svg.getBoundingClientRect()

      expect([over.left, over.top, over.width, over.height]).toEqual([
        under.left,
        under.top,
        under.width,
        under.height,
      ])
      expect(getComputedStyle(overlay).pointerEvents).toBe('none')
    })
  }

  it('names its svg with ariaLabel, for screen readers', async () => {
    const { svg } = await renderChart(
      '<mira-line-chart ariaLabel="Solar output by hour" />',
    )

    expect(svg.getAttribute('role')).toBe('img')
    expect(svg.getAttribute('aria-label')).toBe('Solar output by hour')
  })

  describe('layers', () => {
    it('does not warn when the only series is swapped', async () => {
      const usage = signal(false)
      const warn = spyOn(console, 'warn')
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            @if (usage()) {
              <mira-line dataKey="usage" />
            } @else {
              <mira-line dataKey="solar" />
            }
          </mira-line-chart>
        `,
        {
          data: [
            { solar: 1, usage: 2 },
            { solar: 2, usage: 1 },
          ],
          usage,
        },
      )

      usage.set(true)
      await rendered.fixture.whenStable()
      await nextFrame(rendered)

      expect(warn.calls.allArgs().flat().join(' ')).not.toContain('NG0956')
    })

    it('keeps the layers after a hidden series in place', async () => {
      const bHidden = signal(false)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="a" />
            <mira-line dataKey="b" [hidden]="bHidden()" />
            <mira-line dataKey="c" />
          </mira-line-chart>
        `,
        {
          data: [
            { a: 1, b: 2, c: 3 },
            { a: 3, b: 2, c: 1 },
          ],
          bHidden,
        },
      )
      const curves = (): Element[] =>
        Array.from(rendered.svg.querySelectorAll('.mira-line-curve'))
      const [a, , c] = curves()

      bHidden.set(true)
      await rendered.fixture.whenStable()
      await nextFrame(rendered)

      expect(curves().length).toBe(2)
      expect(curves()[0]).toBe(a)
      expect(curves()[1]).toBe(c)
    })
  })

  describe('plot', () => {
    it('leaves a margin of 10px, and 20px on the right', async () => {
      const { chart } = await renderChart(
        '<mira-line-chart [width]="400" [height]="200" />',
      )

      expect(chart.plot()).toEqual({
        left: 10,
        top: 10,
        width: 370,
        height: 180,
      })
    })

    it('takes the sides of the margin it is given, and the others by default', async () => {
      const { chart } = await renderChart(`
        <mira-line-chart
          [width]="400"
          [height]="200"
          [margin]="{ left: 40, top: 0 }"
        />
      `)

      expect(chart.plot()).toEqual({
        left: 40,
        top: 0,
        width: 340,
        height: 190,
      })
    })

    it('leaves room for its axes: 60px for the y axis, 30px for the x axis', async () => {
      const { chart } = await renderChart(`
        <mira-line-chart [width]="400" [height]="200">
          <mira-x-axis />
          <mira-y-axis />
        </mira-line-chart>
      `)

      expect(chart.plot()).toEqual({
        left: 70,
        top: 10,
        width: 310,
        height: 150,
      })
    })

    it('leaves the room its axes ask for', async () => {
      const { chart } = await renderChart(`
        <mira-line-chart [width]="400" [height]="200">
          <mira-x-axis [height]="20" />
          <mira-y-axis [width]="40" />
        </mira-line-chart>
      `)

      expect(chart.plot()).toEqual({
        left: 50,
        top: 10,
        width: 330,
        height: 160,
      })
    })

    it('leaves room for a y axis on the right too, as wide as it asks', async () => {
      const { chart } = await renderChart(`
        <mira-line-chart [width]="400" [height]="200">
          <mira-y-axis />
          <mira-y-axis position="right" [width]="40" />
        </mira-line-chart>
      `)

      expect(chart.plot()).toEqual({
        left: 70,
        top: 10,
        width: 270,
        height: 180,
      })
    })

    it('leaves no room on the left for a y axis on the right', async () => {
      const { chart } = await renderChart(`
        <mira-line-chart [width]="400" [height]="200">
          <mira-y-axis position="right" />
        </mira-line-chart>
      `)

      expect(chart.plot()).toEqual({
        left: 10,
        top: 10,
        width: 310,
        height: 180,
      })
    })

    // Nor are they a second axis of a kind, which throws.
    it('leaves room for its own axes, not for those of a chart in its tooltip', async () => {
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <mira-x-axis />
            <mira-y-axis />
            <mira-line dataKey="solar" />
            <mira-tooltip>
              <ng-template miraTooltipContent>
                <mira-line-chart [data]="day" [width]="100" [height]="50">
                  <mira-x-axis />
                  <mira-y-axis position="right" />
                  <mira-line dataKey="solar" />
                </mira-line-chart>
              </ng-template>
            </mira-tooltip>
          </mira-line-chart>
        `,
        { day: [{ solar: 3 }, { solar: 87 }, { solar: 40 }] },
      )

      // The tooltip shows the chart in it while the pointer is on a datum.
      await pointAt(rendered, 225, 100)

      expect(
        rendered.fixture.nativeElement.querySelectorAll('svg').length,
      ).toBe(2)
      expect(rendered.chart.plot()).toEqual({
        left: 70,
        top: 10,
        width: 310,
        height: 150,
      })
    })

    it('has no width or height left in a chart smaller than its margin and axes', async () => {
      const { chart } = await renderChart(`
        <mira-line-chart [width]="50" [height]="40">
          <mira-x-axis />
          <mira-y-axis />
        </mira-line-chart>
      `)

      expect(chart.plot()).toEqual({ left: 70, top: 10, width: 0, height: 0 })
    })
  })

  // A second axis of a kind would be drawn over the first and count for
  // nothing. Angular reports what a render throws, as well as rejecting it.
  describe('axes', () => {
    const tooManyOnTheLeft =
      'A chart takes one <mira-y-axis> on the left, and one with position="right" on the right: it has 2 on the left.'

    let report: jasmine.Spy

    beforeEach(() => {
      report = spyOn(console, 'error')
    })

    it('throws on a second x axis', async () => {
      await expectAsync(
        renderChart(`
          <mira-line-chart [data]="[{ solar: 2 }]">
            <mira-x-axis />
            <mira-x-axis />
          </mira-line-chart>
        `),
      ).toBeRejectedWithError('A chart takes one <mira-x-axis>: it has 2.')
      expect(report).toHaveBeenCalled()
    })

    it('says how many x axes the chart has', async () => {
      await expectAsync(
        renderChart(`
          <mira-line-chart [data]="[{ solar: 2 }]">
            <mira-x-axis />
            <mira-x-axis />
            <mira-x-axis />
          </mira-line-chart>
        `),
      ).toBeRejectedWithError('A chart takes one <mira-x-axis>: it has 3.')
    })

    it('throws on a second y axis on the left', async () => {
      await expectAsync(
        renderChart(`
          <mira-line-chart [data]="[{ solar: 2 }]">
            <mira-y-axis />
            <mira-y-axis position="right" />
            <mira-y-axis position="left" />
          </mira-line-chart>
        `),
      ).toBeRejectedWithError(tooManyOnTheLeft)
    })

    it('throws on a second y axis on the right', async () => {
      await expectAsync(
        renderChart(`
          <mira-line-chart [data]="[{ solar: 2 }]">
            <mira-y-axis position="right" />
            <mira-y-axis />
            <mira-y-axis position="right" />
            <mira-y-axis position="right" />
          </mira-line-chart>
        `),
      ).toBeRejectedWithError(
        'A chart takes one <mira-y-axis> on the left, and one with position="right" on the right: it has 3 on the right.',
      )
    })

    it('throws as a y axis moves to a side that has one', async () => {
      const position = signal<YAxisPosition>('right')
      const { fixture } = await renderChart(
        `
          <mira-line-chart [data]="[{ solar: 2 }]">
            <mira-y-axis />
            <mira-y-axis [position]="position()" />
          </mira-line-chart>
        `,
        { position },
      )

      position.set('left')

      await expectAsync(fixture.whenStable()).toBeRejectedWithError(
        tooManyOnTheLeft,
      )
    })
  })

  describe('y scale', () => {
    // A plot from 10 to 160 down the svg: 150px tall.
    const template = `
      <mira-line-chart [data]="data()" [width]="400" [height]="200">
        <mira-x-axis />
        <mira-y-axis [tickCount]="tickCount()" />
        <mira-line dataKey="solar" />
        <mira-line dataKey="usage" [hidden]="usageHidden()" />
      </mira-line-chart>
    `

    function render(
      data: object[],
      { usageHidden = false, tickCount = 5 } = {},
    ): ReturnType<typeof renderChart> {
      return renderChart(template, {
        data: signal(data),
        usageHidden: signal(usageHidden),
        tickCount: signal(tickCount),
      })
    }

    // From 43 up: without zero, the axis would start at 40.
    const day = [
      { solar: 43, usage: 50 },
      { solar: 87, usage: 120 },
      { solar: 60, usage: 70 },
    ]

    it('fits the values of every series, and zero, rounded out to round ticks', async () => {
      const { chart } = await render(day)

      expect(tickValues(chart.yScale().ticks)).toEqual([
        0, 20, 40, 60, 80, 100, 120,
      ])
    })

    it('leaves a hidden series out', async () => {
      const { chart } = await render(day, { usageHidden: true })

      expect(tickValues(chart.yScale().ticks)).toEqual([0, 20, 40, 60, 80, 100])
    })

    it('reaches below zero for values below zero', async () => {
      const { chart } = await render([{ solar: -35 }, { solar: 87 }], {
        usageHidden: true,
      })

      expect(tickValues(chart.yScale().ticks)).toEqual([
        -40, -20, 0, 20, 40, 60, 80, 100,
      ])
    })

    it('reaches up to zero for values all below zero', async () => {
      const { chart } = await render([{ solar: -7 }, { solar: -3 }], {
        usageHidden: true,
      })

      expect(tickValues(chart.yScale().ticks)).toEqual([
        -7, -6, -5, -4, -3, -2, -1, 0,
      ])
    })

    it('runs from 0 to 1, with no ticks, without data', async () => {
      const { chart } = await render([])

      expect(chart.yScale().domain).toEqual([0, 1])
      expect(chart.yScale().ticks).toEqual([])
    })

    it('marks zero alone, at the bottom of the plot, for values that are all zero', async () => {
      const { chart } = await render([
        { solar: 0, usage: 0 },
        { solar: 0, usage: 0 },
      ])

      expect(chart.yScale().domain).toEqual([0, 1])
      expect(chart.yScale().ticks).toEqual([{ value: 0, offset: 160 }])
    })

    it('takes about as many ticks as the y axis asks for', async () => {
      const { chart } = await render(day, { usageHidden: true, tickCount: 2 })

      expect(tickValues(chart.yScale().ticks)).toEqual([0, 50, 100])
    })

    it('maps zero onto the bottom of the plot, and the top tick onto its top', async () => {
      const { chart } = await render(day, { usageHidden: true })

      expect(chart.yScale()(0)).toBe(160)
      expect(chart.yScale()(100)).toBe(10)
      expect(chart.yScale().ticks.map((tick) => tick.offset)).toEqual([
        160, 130, 100, 70, 40, 10,
      ])
    })

    it('starts at 0, not -0, from a lowest value of -0', async () => {
      const { chart } = await render([{ solar: -0 }, { solar: 2 }], {
        usageHidden: true,
      })
      const { domain, invert } = chart.yScale()
      const { top, height } = chart.plot()

      expect(Object.is(domain[0], 0)).toBeTrue()
      expect(Object.is(invert(top + height), 0)).toBeTrue()
    })

    it('is a scale of numbers over the rounded-out values, which gives a y back', async () => {
      const { chart } = await render(day, { usageHidden: true })
      const scale = chart.yScale()

      expect(scale.type).toBe('number')
      expect(scale.domain).toEqual([0, 100])
      expect(scale.invert(160)).toBe(0)
      expect(scale.invert(85)).toBe(50)
      expect(scale.invert(10)).toBe(100)
    })

    it('follows the data', async () => {
      const data = signal<object[]>(day)
      const rendered = await renderChart(template, {
        data,
        usageHidden: signal(true),
        tickCount: signal(5),
      })

      data.set([{ solar: 7 }])
      await rendered.fixture.whenStable()

      expect(tickValues(rendered.chart.yScale().ticks)).toEqual([
        0, 1, 2, 3, 4, 5, 6, 7,
      ])
    })
  })

  describe('right y scale', () => {
    // A home's usage of energy in kWh, and the price of a kWh in €: a plot
    // from 10 to 160 down the svg, as above.
    const template = `
      <mira-line-chart [data]="data" [width]="400" [height]="200">
        <mira-x-axis />
        <mira-y-axis [tickCount]="tickCount" />
        <mira-line dataKey="usage" [yAxis]="usageAxis()" />
        <mira-line
          dataKey="price"
          [yAxis]="priceAxis()"
          [hidden]="priceHidden"
        />
      </mira-line-chart>
    `

    const months = [
      { usage: 410, price: 0.31 },
      { usage: 380, price: 0.24 },
    ]

    function render({
      usageAxis = 'left',
      priceAxis = 'right',
      priceHidden = false,
      tickCount = 5,
    }: {
      usageAxis?: YAxisPosition
      priceAxis?: YAxisPosition
      priceHidden?: boolean
      tickCount?: number
    } = {}): ReturnType<typeof renderChart> {
      return renderChart(template, {
        data: months,
        usageAxis: signal(usageAxis),
        priceAxis: signal(priceAxis),
        priceHidden,
        tickCount,
      })
    }

    const usageTicks = [0, 100, 200, 300, 400, 500]
    const priceTicks = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35]

    it('fits each side to the series measured on it, and zero, rounded out to round ticks', async () => {
      const { chart } = await render()

      expect(tickValues(chart.yScale().ticks)).toEqual(usageTicks)
      expect(tickValues(chart.rightYScale().ticks)).toEqual(priceTicks)
    })

    it('maps zero onto the bottom of the plot, and the top tick onto its top', async () => {
      const { chart } = await render()
      const scale = chart.rightYScale()

      expect(scale.type).toBe('number')
      expect(scale(0)).toBe(160)
      expect(scale(0.35)).toBe(10)
      expect(scale.invert(10)).toBe(0.35)
    })

    it('measures a series on the left unless it says otherwise', async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="usage" />
            <mira-line dataKey="price" yAxis="right" />
          </mira-line-chart>
        `,
        { data: months },
      )
      const [usage] = chart.series()

      expect(usage.yAxis()).toBe('left')
      expect(tickValues(chart.yScale().ticks)).toEqual(usageTicks)
      expect(tickValues(chart.rightYScale().ticks)).toEqual(priceTicks)
    })

    it('places values on the right as on the left while no series is measured on the right', async () => {
      const { chart } = await render({ priceAxis: 'left' })

      expect(chart.yScale().domain).toEqual([0, 500])
      expect(chart.rightYScale().domain).toEqual([0, 500])
      expect(chart.rightYScale().ticks).toEqual(chart.yScale().ticks)
    })

    it('places values on the left as on the right while no series is measured on the left', async () => {
      const { chart } = await render({ usageAxis: 'right' })

      expect(chart.rightYScale().domain).toEqual([0, 500])
      expect(chart.yScale().domain).toEqual([0, 500])
      expect(chart.yScale().ticks).toEqual(chart.rightYScale().ticks)
    })

    it("has no ticks on a side whose series are all hidden, rather than the other side's", async () => {
      const { chart } = await render({ priceHidden: true })

      expect(tickValues(chart.yScale().ticks)).toEqual(usageTicks)
      expect(chart.rightYScale().domain).toEqual([0, 1])
      expect(chart.rightYScale().ticks).toEqual([])
    })

    it("takes the left y axis' tickCount on the right too, without a right axis", async () => {
      const { chart } = await render({ tickCount: 2 })

      expect(tickValues(chart.yScale().ticks)).toEqual([0, 200, 400, 600])
      expect(tickValues(chart.rightYScale().ticks)).toEqual([0, 0.2, 0.4])
    })

    it("takes the right y axis' tickCount on the right", async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-y-axis />
            <mira-y-axis position="right" [tickCount]="2" />
            <mira-line dataKey="usage" />
            <mira-line dataKey="price" yAxis="right" />
          </mira-line-chart>
        `,
        { data: months },
      )

      expect(tickValues(chart.yScale().ticks)).toEqual(usageTicks)
      expect(tickValues(chart.rightYScale().ticks)).toEqual([0, 0.2, 0.4])
    })

    it('takes the tickCount of a lone right y axis on the side it marks', async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-y-axis position="right" [tickCount]="2" />
            <mira-line dataKey="usage" />
          </mira-line-chart>
        `,
        { data: months },
      )

      expect(tickValues(chart.rightYScale().ticks)).toEqual([0, 200, 400, 600])
      expect(tickValues(chart.yScale().ticks)).toEqual([0, 200, 400, 600])
    })

    it('takes the tickCount of a lone left y axis on the side it marks', async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-y-axis [tickCount]="2" />
            <mira-line dataKey="usage" yAxis="right" />
          </mira-line-chart>
        `,
        { data: months },
      )

      expect(tickValues(chart.yScale().ticks)).toEqual([0, 200, 400, 600])
    })

    // On their own, -10 to 0 by 1 and -10 to 6 by 2: zero has to move. With
    // 10 and 5, both sides would take 8 steps of 2.
    it("takes the one y axis' tickCount for both sides where zero has to move", async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-y-axis [tickCount]="10" />
            <mira-line dataKey="left" />
            <mira-line dataKey="right" yAxis="right" />
          </mira-line-chart>
        `,
        {
          data: [
            { left: -10, right: -10 },
            { left: -3, right: 5 },
          ],
        },
      )
      const steps = Array.from({ length: 16 }, (_, index) => index - 10)

      expect(tickValues(chart.yScale().ticks)).toEqual(steps)
      expect(tickValues(chart.rightYScale().ticks)).toEqual(steps)
    })

    it('follows a series as it goes to the other side', async () => {
      const priceAxis = signal<YAxisPosition>('right')
      const rendered = await renderChart(template, {
        data: months,
        usageAxis: signal('left'),
        priceAxis,
        priceHidden: false,
        tickCount: 5,
      })

      priceAxis.set('left')
      await rendered.fixture.whenStable()

      expect(tickValues(rendered.chart.rightYScale().ticks)).toEqual(usageTicks)

      priceAxis.set('right')
      await rendered.fixture.whenStable()

      expect(tickValues(rendered.chart.rightYScale().ticks)).toEqual(priceTicks)
    })

    describe('with values below zero', () => {
      // The home's balance with the grid in kWh, below zero in winter, on the
      // left, and the price of a kWh on the right. On their own, the balance
      // takes [-200, 300], zero two fifths up, and the price [0, 0.35].
      const balanceTemplate = `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-x-axis />
          <mira-y-axis [tickCount]="leftCount" />
          <mira-y-axis position="right" [tickCount]="rightCount" />
          <mira-line dataKey="balance" />
          <mira-line dataKey="price" yAxis="right" [hidden]="priceHidden" />
        </mira-line-chart>
      `

      const balanceMonths = [
        { balance: -150, price: 0.31 },
        { balance: 300, price: 0.24 },
      ]

      function renderBalance({
        priceHidden = false,
        leftCount = 5,
        rightCount = 5,
      } = {}): ReturnType<typeof renderChart> {
        return renderChart(balanceTemplate, {
          data: balanceMonths,
          priceHidden,
          leftCount,
          rightCount,
        })
      }

      const balanceTicks = [-200, -100, 0, 100, 200, 300, 400]
      const alignedPriceTicks = [-0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4]

      it('puts zero at the same height on both sides, as their own ticks would not', async () => {
        const { chart } = await renderBalance()

        expect(tickValues(chart.yScale().ticks)).toEqual(balanceTicks)
        expect(tickValues(chart.rightYScale().ticks)).toEqual(alignedPriceTicks)
        // A third of the way up the plot, from 160 to 10.
        expect(chart.yScale()(0)).toBeCloseTo(110, 9)
        expect(chart.rightYScale()(0)).toBeCloseTo(110, 9)
      })

      it("takes the two y axes' tickCount on average", async () => {
        const { chart } = await renderBalance({ leftCount: 2, rightCount: 8 })

        expect(tickValues(chart.yScale().ticks)).toEqual(balanceTicks)
        expect(tickValues(chart.rightYScale().ticks)).toEqual(alignedPriceTicks)
      })

      it("keeps zero at the other side's height on a side whose series are all hidden, with no ticks", async () => {
        const { chart } = await renderBalance({ priceHidden: true })

        expect(tickValues(chart.yScale().ticks)).toEqual([
          -200, -100, 0, 100, 200, 300,
        ])
        expect(chart.rightYScale().domain).toEqual([-2 / 3, 1])
        expect(chart.rightYScale().ticks).toEqual([])
        // Two fifths of the way up the plot, from 160 to 10.
        expect(chart.yScale()(0)).toBeCloseTo(100, 9)
        expect(chart.rightYScale()(0)).toBeCloseTo(100, 9)
      })

      // The x axis runs along the left scale's zero.
      it("keeps the x axis at the right side's zero while the series on the left are all hidden", async () => {
        const { chart, svg } = await renderChart(
          `
            <mira-line-chart [data]="data" [width]="400" [height]="200">
              <mira-x-axis />
              <mira-y-axis />
              <mira-y-axis position="right" />
              <mira-line dataKey="price" [hidden]="true" />
              <mira-line dataKey="balance" yAxis="right" />
            </mira-line-chart>
          `,
          { data: balanceMonths },
        )
        const xAxisLine = svg.querySelector('g.mira-x-axis > line')

        expect(chart.yScale().domain).toEqual([-2 / 3, 1])
        expect(chart.yScale().ticks).toEqual([])
        expect(tickValues(chart.rightYScale().ticks)).toEqual([
          -200, -100, 0, 100, 200, 300,
        ])
        // Two fifths of the way up the plot, from 160 to 10.
        expect(Number(xAxisLine?.getAttribute('y1'))).toBeCloseTo(100, 9)
      })
    })
  })

  describe('spans', () => {
    // solar and usage in one stack, and wind on its own: a plot from 10 to
    // 160 down the svg, as above.
    const template = `
      <mira-line-chart [data]="data" [width]="400" [height]="200">
        <mira-x-axis />
        <mira-y-axis />
        <mira-line dataKey="solar" [stackId]="stackId()" />
        <mira-line
          dataKey="usage"
          [stackId]="stackId()"
          [hidden]="usageHidden()"
        />
        <mira-line dataKey="wind" />
      </mira-line-chart>
    `

    const day = [
      { solar: 43, usage: 50, wind: 5 },
      { solar: 87, usage: 120, wind: 10 },
    ]

    function render(
      data: object[],
      { stackId = 'power', usageHidden = false } = {},
    ): ReturnType<typeof renderChart> {
      return renderChart(template, {
        data,
        stackId: signal(stackId),
        usageHidden: signal(usageHidden),
      })
    }

    it('stacks the series that share a stackId, and rests the others on zero', async () => {
      const { chart } = await render(day)
      const [solar, usage, wind] = chart.series()

      expect(chart.spans().get(solar)).toEqual([
        { value: 43, start: 0, end: 43 },
        { value: 87, start: 0, end: 87 },
      ])
      expect(chart.spans().get(usage)).toEqual([
        { value: 50, start: 43, end: 93 },
        { value: 120, start: 87, end: 207 },
      ])
      expect(chart.spans().get(wind)).toEqual([
        { value: 5, start: 0, end: 5 },
        { value: 10, start: 0, end: 10 },
      ])
    })

    it('fits the y axis to the stacks', async () => {
      const { chart } = await render(day)

      expect(tickValues(chart.yScale().ticks)).toEqual([
        0, 50, 100, 150, 200, 250,
      ])
    })

    it('fits the values below zero, stacked down from zero apart from those above', async () => {
      const { chart } = await render([
        { solar: 30, usage: -20, wind: 0 },
        { solar: 40, usage: -25, wind: 0 },
      ])

      expect(tickValues(chart.yScale().ticks)).toEqual([
        -30, -20, -10, 0, 10, 20, 30, 40,
      ])
    })

    it('leaves a hidden series out of its stack, with no spans', async () => {
      const { chart } = await render(day, { usageHidden: true })
      const [solar, usage] = chart.series()

      expect(chart.spans().has(usage)).toBeFalse()
      expect(
        chart
          .spans()
          .get(solar)
          ?.map((span) => span?.end),
      ).toEqual([43, 87])
      expect(tickValues(chart.yScale().ticks)).toEqual([0, 20, 40, 60, 80, 100])
    })

    it('stacks nothing once the stackId is ""', async () => {
      const stackId = signal('power')
      const rendered = await renderChart(template, {
        data: day,
        stackId,
        usageHidden: signal(false),
      })

      stackId.set('')
      await rendered.fixture.whenStable()

      const { chart } = rendered
      const [, usage] = chart.series()

      expect(usage.stackId()).toBeUndefined()
      expect(chart.spans().get(usage)?.[1]).toEqual({
        value: 120,
        start: 0,
        end: 120,
      })
      expect(tickValues(chart.yScale().ticks)).toEqual([
        0, 20, 40, 60, 80, 100, 120,
      ])
    })

    it('goes in the order the series are written, both sides together', async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="solar" yAxis="right" />
            <mira-line dataKey="usage" />
            <mira-line dataKey="wind" yAxis="right" />
          </mira-line-chart>
        `,
        { data: day },
      )

      expect([...chart.spans().keys()]).toEqual(chart.visibleSeries())
    })

    it('stacks only the series measured on the same side', async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="solar" stackId="power" />
            <mira-line dataKey="usage" stackId="power" yAxis="right" />
            <mira-line dataKey="wind" stackId="power" yAxis="right" />
          </mira-line-chart>
        `,
        { data: day },
      )
      const [solar, usage, wind] = chart.series()

      expect(chart.spans().get(solar)).toEqual([
        { value: 43, start: 0, end: 43 },
        { value: 87, start: 0, end: 87 },
      ])
      expect(chart.spans().get(usage)).toEqual([
        { value: 50, start: 0, end: 50 },
        { value: 120, start: 0, end: 120 },
      ])
      expect(chart.spans().get(wind)).toEqual([
        { value: 5, start: 50, end: 55 },
        { value: 10, start: 120, end: 130 },
      ])
      expect(tickValues(chart.yScale().ticks)).toEqual([0, 20, 40, 60, 80, 100])
      expect(tickValues(chart.rightYScale().ticks)).toEqual([
        0, 20, 40, 60, 80, 100, 120, 140,
      ])
    })
  })

  describe('palette', () => {
    const data = [
      { a: 1, b: 2, c: 3, d: 4 },
      { a: 2, b: 3, c: 4, d: 5 },
    ]

    // Ten keys, and two data with a value under each, for many series.
    const keys = Array.from({ length: 10 }, (_, index) => `k${index + 1}`)
    const many = [1, 2].map((value) =>
      Object.fromEntries(keys.map((key) => [key, value])),
    )

    // The palette's color of each series, in the order they're written:
    // undefined for one it gives none.
    function paletteOf(chart: MiraCartesianContext): Array<string | undefined> {
      return chart.series().map((series) => chart.palette().get(series))
    }

    // The color each line is drawn in, as the page paints it.
    function strokesOf(svg: SVGSVGElement): string[] {
      return Array.from(
        svg.querySelectorAll('path.mira-line-curve'),
        (path) => getComputedStyle(path).stroke,
      )
    }

    // The theme's colors of the palette at these places, from 1.
    function own(...slots: number[]): string[] {
      return slots.map((slot) => `var(--_mira-palette-color-${slot})`)
    }

    it('gives the series its colors in the order they are written, and they draw in them', async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="a" />
            <mira-line dataKey="b" />
            <mira-area dataKey="c" />
          </mira-line-chart>
        `,
        { data },
      )

      expect(paletteOf(chart)).toEqual(own(1, 2, 3))
      expect(chart.series().map((series) => series.color())).toEqual(
        own(1, 2, 3),
      )
    })

    for (const [scheme, colors] of [
      [
        'light',
        [
          'rgb(37, 125, 224)',
          'rgb(244, 114, 48)',
          'rgb(0, 184, 148)',
          'rgb(242, 166, 0)',
          'rgb(238, 127, 172)',
          'rgb(0, 138, 23)',
          'rgb(106, 76, 226)',
          'rgb(236, 70, 71)',
        ],
      ],
      [
        'dark',
        [
          'rgb(51, 140, 237)',
          'rgb(231, 102, 36)',
          'rgb(0, 168, 136)',
          'rgb(210, 142, 5)',
          'rgb(226, 77, 139)',
          'rgb(10, 172, 35)',
          'rgb(152, 135, 239)',
          'rgb(235, 98, 99)',
        ],
      ],
    ] as const) {
      it(`draws eight series in its eight colors, on a ${scheme} page`, async () => {
        const { svg } = await renderChart(
          `
            <div [style]="style">
              <mira-line-chart [data]="many" [width]="400" [height]="200">
                @for (key of keys; track key) {
                  <mira-line [dataKey]="key" />
                }
              </mira-line-chart>
            </div>
          `,
          { many, keys: keys.slice(0, 8), style: `color-scheme: ${scheme}` },
        )

        expect(strokesOf(svg)).toEqual([...colors])
      })
    }

    it("takes an app's eight colors in place of its own", async () => {
      // rgb(1, 1, 1) for the first, rgb(2, 2, 2) for the second, and on.
      const grays = keys.slice(0, 8).map((_, index) => {
        const value = index + 1

        return `rgb(${value}, ${value}, ${value})`
      })
      const { svg } = await renderChart(
        `
          <div [style]="style">
            <mira-line-chart [data]="many" [width]="400" [height]="200">
              @for (key of keys; track key) {
                <mira-line [dataKey]="key" />
              }
            </mira-line-chart>
          </div>
        `,
        {
          many,
          keys: keys.slice(0, 8),
          style: grays
            .map((gray, index) => `--mira-palette-color-${index + 1}: ${gray}`)
            .join('; '),
        },
      )

      expect(strokesOf(svg)).toEqual(grays)
    })

    it('takes --mira-palette-color-9 and on past the eighth series, and its colors from the first again where they are unset', async () => {
      const { chart, svg } = await renderChart(
        `
          <div style="--mira-palette-color-9: rgb(1, 2, 3)">
            <mira-line-chart [data]="many" [width]="400" [height]="200">
              @for (key of keys; track key) {
                <mira-line [dataKey]="key" />
              }
            </mira-line-chart>
          </div>
        `,
        { many, keys },
      )

      expect(paletteOf(chart).slice(7)).toEqual([
        'var(--_mira-palette-color-8)',
        'var(--mira-palette-color-9, var(--_mira-palette-color-1))',
        'var(--mira-palette-color-10, var(--_mira-palette-color-2))',
      ])
      expect(strokesOf(svg).slice(7)).toEqual([
        'rgb(236, 70, 71)',
        'rgb(1, 2, 3)',
        'rgb(244, 114, 48)',
      ])
    })

    it('gives a series with a color of its own none, and goes on from the series before it', async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="a" stroke="#6b7280" />
            <mira-line dataKey="b" />
            <mira-area dataKey="c" stroke="#d97706" />
            <mira-area dataKey="d" fill="#fde68a" />
            <mira-line dataKey="a" stroke="" />
          </mira-line-chart>
        `,
        { data },
      )

      // An area's own color is its line's: one with a fill only takes a
      // color for its line; and an empty color is none.
      expect(paletteOf(chart)).toEqual([
        undefined,
        ...own(1),
        undefined,
        ...own(2, 3),
      ])
      expect(chart.series().map((series) => series.color())).toEqual([
        '#6b7280',
        ...own(1),
        '#d97706',
        ...own(2, 3),
      ])
    })

    it('keeps the colors as a series is hidden', async () => {
      const bHidden = signal(false)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="a" />
            <mira-line dataKey="b" [hidden]="bHidden()" />
            <mira-line dataKey="c" />
          </mira-line-chart>
        `,
        { data, bHidden },
      )

      bHidden.set(true)
      await rendered.fixture.whenStable()

      expect(paletteOf(rendered.chart)).toEqual(own(1, 2, 3))
      expect(strokesOf(rendered.svg)).toEqual([
        'rgb(37, 125, 224)',
        'rgb(0, 184, 148)',
      ])
    })

    it('keeps the colors as a series is removed, and gives the next one to come the first color no series has', async () => {
      const withB = signal(true)
      const withD = signal(false)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="a" />
            @if (withB()) {
              <mira-line dataKey="b" />
            }
            <mira-line dataKey="c" />
            @if (withD()) {
              <mira-line dataKey="d" />
            }
          </mira-line-chart>
        `,
        { data, withB, withD },
      )

      withB.set(false)
      await rendered.fixture.whenStable()

      expect(paletteOf(rendered.chart)).toEqual(own(1, 3))

      withD.set(true)
      await rendered.fixture.whenStable()

      // d, written after c, takes the color b left.
      expect(paletteOf(rendered.chart)).toEqual(own(1, 3, 2))

      withB.set(true)
      await rendered.fixture.whenStable()

      // b, back, is a new series: it takes the first color none has.
      expect(paletteOf(rendered.chart)).toEqual(own(1, 4, 3, 2))
    })

    it('goes on from the color before a series whose own color is bound, with a legend written before it', async () => {
      // The legend reads the colors before a's stroke is bound.
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            @if (on) {
              <mira-legend position="top" />
            }
            @if (on) {
              <mira-line dataKey="a" [stroke]="gray" />
            }
            <mira-line dataKey="b" />
          </mira-line-chart>
        `,
        { data, on: true, gray: '#6b7280' },
      )

      expect(paletteOf(chart)).toEqual([undefined, ...own(1)])
    })

    it('goes on from the color before a series whose own color is bound, with a legend out of the chart written before it', async () => {
      const { chart, fixture } = await renderChart(
        `
          @if (on) {
            <header><mira-legend [for]="chart" /></header>
          }
          <mira-line-chart #chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="d" />
            @for (key of keys; track key) {
              <mira-line
                [dataKey]="key"
                [stroke]="key === 'a' ? '#6b7280' : undefined"
              />
            }
          </mira-line-chart>
        `,
        { data, on: true, keys: ['a', 'b', 'c'] },
      )
      const icons = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
          'header .mira-legend-icon',
        ),
        (icon) => icon.style.color,
      )

      expect(paletteOf(chart)).toEqual([...own(1), undefined, ...own(2, 3)])
      expect(icons).toEqual([...own(1), 'rgb(107, 114, 128)', ...own(2, 3)])
    })

    it('goes on from the color before as a series with its own color comes along with one without', async () => {
      const more = signal(false)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            @if (on) {
              <mira-legend position="top" />
            }
            <mira-line dataKey="d" />
            @if (more()) {
              <mira-line dataKey="a" [stroke]="gray" />
              <mira-line dataKey="b" />
            }
          </mira-line-chart>
        `,
        { data, on: true, more, gray: '#6b7280' },
      )

      more.set(true)
      await rendered.fixture.whenStable()

      expect(paletteOf(rendered.chart)).toEqual([
        ...own(1),
        undefined,
        ...own(2),
      ])
    })

    it('takes its color back from a series once it has one of its own, and gives it one again once it has none', async () => {
      const stroke = signal<string | undefined>(undefined)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="a" [stroke]="stroke()" />
            <mira-line dataKey="b" />
          </mira-line-chart>
        `,
        { data, stroke },
      )

      stroke.set('#6b7280')
      await rendered.fixture.whenStable()

      expect(paletteOf(rendered.chart)).toEqual([undefined, ...own(2)])

      stroke.set(undefined)
      await rendered.fixture.whenStable()

      expect(paletteOf(rendered.chart)).toEqual(own(1, 2))
    })
  })

  describe('x labels', () => {
    const day = [{ hour: '06' }, { hour: '12' }, { hour: '18' }]

    it("are the values under the x axis's dataKey", async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="day">
            <mira-x-axis dataKey="hour" />
          </mira-line-chart>
        `,
        { day },
      )

      expect(chart.labels()).toEqual(['06', '12', '18'])
    })

    it('are the indexes without an x axis', async () => {
      const { chart } = await renderChart('<mira-line-chart [data]="day" />', {
        day,
      })

      expect(chart.labels()).toEqual(['0', '1', '2'])
    })

    it("are the indexes without the x axis's dataKey", async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="day">
            <mira-x-axis />
          </mira-line-chart>
        `,
        { day },
      )

      expect(chart.labels()).toEqual(['0', '1', '2'])
    })

    it('read a number as text, zero too, and nothing as nothing', async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="years">
            <mira-x-axis dataKey="year" />
          </mira-line-chart>
        `,
        { years: [{ year: 2024 }, { year: 0 }, { year: null }, {}] },
      )

      expect(chart.labels()).toEqual(['2024', '0', '', ''])
    })

    it("are, on a number axis, the values as numbers in the app's locale, as the tooltip writes values", async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data">
            <mira-x-axis type="number" dataKey="day" />
          </mira-line-chart>
        `,
        {
          data: [
            { day: 1234.5678 },
            { day: 0.0004 },
            { day: -0 },
            { day: 'Tuesday' },
            {},
          ],
        },
      )

      expect(chart.labels()).toEqual(['1,234.568', '0.0004', '0', '', ''])
    })

    it("are, on a number axis, the values as the x axis' tickFormat writes them", async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data">
            <mira-x-axis type="number" dataKey="day" [tickFormat]="dayOf" />
          </mira-line-chart>
        `,
        { data: [{ day: 3 }, {}], dayOf: (value: number) => `day ${value}` },
      )

      expect(chart.labels()).toEqual(['day 3', ''])
    })

    it("are, on a number axis, the values as the x axis' labelFormat writes them, before its tickFormat", async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data">
            <mira-x-axis
              type="number"
              dataKey="day"
              [tickFormat]="weekOf"
              [labelFormat]="dayOf"
            />
          </mira-line-chart>
        `,
        {
          data: [{ day: 3 }, {}],
          weekOf: (value: number) => `week ${Math.ceil(value / 7)}`,
          dayOf: (value: number) => `day ${value}`,
        },
      )

      expect(chart.labels()).toEqual(['day 3', ''])
    })

    it('are, on a number axis without a dataKey, the indexes as numbers', async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data">
            <mira-x-axis type="number" />
          </mira-line-chart>
        `,
        { data: [{}, {}] },
      )

      expect(chart.labels()).toEqual(['0', '1'])
    })
  })

  describe('number axis', () => {
    // A plot from 10 to 380 across the svg and from 10 to 160 down it, with
    // each datum at its value along x.
    const template = `
      <mira-line-chart [data]="data()" [width]="400" [height]="200">
        <mira-x-axis type="number" [dataKey]="dataKey()" />
        <mira-line dataKey="solar" [hidden]="hidden()" />
      </mira-line-chart>
    `

    function render(
      data: object[],
      { hidden = false } = {},
    ): ReturnType<typeof renderChart> {
      return renderChart(template, {
        data: signal(data),
        dataKey: signal('day'),
        hidden: signal(hidden),
      })
    }

    it('places each datum at its value, from the lowest at the left edge of the plot to the highest at its right', async () => {
      const { chart } = await render([
        { day: 0, solar: 1 },
        { day: 10, solar: 2 },
        { day: 40, solar: 3 },
      ])

      expect(chart.xScale().type).toBe('number')
      expect(chart.xScale().domain).toEqual([0, 40])
      expect(chart.positions()).toEqual([10, 102.5, 380])
    })

    it('spans the values exactly, with neither zero nor ends rounded out', async () => {
      const { chart } = await render([{ day: 3 }, { day: 7 }])

      expect(chart.xScale().domain).toEqual([3, 7])
      expect(chart.positions()).toEqual([10, 380])
    })

    it('keeps the data in their order, whatever their values', async () => {
      const { chart } = await render([{ day: 40 }, { day: 0 }, { day: 10 }])

      expect(chart.positions()).toEqual([380, 10, 102.5])
    })

    it('takes a date as its time in ms', async () => {
      const first = Date.UTC(2026, 0, 1)
      const second = Date.UTC(2026, 0, 2)
      const { chart } = await render([
        { day: new Date(first) },
        { day: new Date(second) },
      ])

      const [start, end] = chart.positions()

      expect(chart.xScale().domain).toEqual([first, second])
      expect(start).toBe(10)
      expect(end).toBeCloseTo(380, 9)
    })

    it('gives a datum without a number or a date there no place, and leaves it out of the span', async () => {
      const { chart } = await render([
        { day: 10 },
        { day: 'Tuesday' },
        {},
        { day: null },
        { day: 50 },
      ])

      expect(chart.xScale().domain).toEqual([10, 50])
      expect(chart.positions()).toEqual([10, null, null, null, 380])
    })

    it('places a single value in the middle of the plot, with a tick at it', async () => {
      const { chart } = await render([{ day: 5 }])

      expect(chart.positions()).toEqual([195])
      expect(chart.xScale().ticks).toEqual([{ value: 5, offset: 195 }])
    })

    it('spans 0 to 1 without data, with no ticks of its own', async () => {
      const { chart } = await render([])

      expect(chart.xScale().domain).toEqual([0, 1])
      expect(chart.xScale().ticks).toEqual([])
      expect(chart.positions()).toEqual([])
    })

    it('spans 0 to 1 without a value, with no ticks of its own', async () => {
      const { chart } = await render([{ day: 'Tuesday' }])

      expect(chart.xScale().domain).toEqual([0, 1])
      expect(chart.xScale().ticks).toEqual([])
      expect(chart.positions()).toEqual([null])
    })

    it('places the data by their indexes without a dataKey', async () => {
      const { chart } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-x-axis type="number" />
          </mira-line-chart>
        `,
        { data: [{}, {}, {}] },
      )

      expect(chart.xScale().domain).toEqual([0, 2])
      expect(chart.positions()).toEqual([10, 195, 380])
    })

    it('makes an end of -0 0, which reads "0"', async () => {
      const { chart } = await render([{ day: -0 }, { day: 10 }])

      expect(Object.is(chart.xScale().domain[0], 0)).toBeTrue()
    })

    it('finds the datum nearest the pointer along x, in any order, the first on a tie', async () => {
      // At 10, 380 and 195.
      const rendered = await render([
        { day: 0, solar: 1 },
        { day: 40, solar: 2 },
        { day: 20, solar: 3 },
      ])

      await pointAt(rendered, 200, 50)

      expect(rendered.chart.activeIndex()).toBe(2)
      expect(rendered.chart.active()?.position).toBe(195)

      // Halfway from 10 to 195.
      await pointAt(rendered, 102.5, 50)

      expect(rendered.chart.activeIndex()).toBe(0)
    })

    it('passes over a datum no visible series has a value at, as one measured for another', async () => {
      const rendered = await render([
        { day: 0, solar: 1 },
        { day: 10 },
        { day: 40, solar: 3 },
      ])

      // Right at the second datum, 92.5 from the first.
      await pointAt(rendered, 102.5, 50)

      expect(rendered.chart.activeIndex()).toBe(0)
    })

    it('finds a datum where one of two series has a value, as from rows of each', async () => {
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-x-axis type="number" dataKey="day" />
            <mira-line dataKey="indoor" />
            <mira-line dataKey="outdoor" />
          </mira-line-chart>
        `,
        {
          data: [
            { day: 0, indoor: 19 },
            { day: 10, outdoor: 2 },
            { day: 40, indoor: 21 },
          ],
        },
      )

      await pointAt(rendered, 102.5, 50)

      expect(rendered.chart.activeIndex()).toBe(1)
    })

    it('passes over a datum no series of a stack has a value at', async () => {
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-x-axis type="number" dataKey="day" />
            <mira-line dataKey="solar" stackId="home" />
            <mira-line dataKey="wind" stackId="home" />
          </mira-line-chart>
        `,
        {
          data: [
            { day: 0, solar: 1, wind: 2 },
            { day: 10 },
            { day: 40, solar: 3, wind: 1 },
          ],
        },
      )

      await pointAt(rendered, 102.5, 50)

      expect(rendered.chart.activeIndex()).toBe(0)
    })

    it('passes over a datum without a place', async () => {
      const rendered = await render([
        { day: 0, solar: 1 },
        { solar: 2 },
        { day: 40, solar: 3 },
      ])

      await pointAt(rendered, 150, 50)

      expect(rendered.chart.activeIndex()).toBe(0)
    })

    it('finds no datum while its every series is hidden', async () => {
      const rendered = await render(
        [
          { day: 0, solar: 1 },
          { day: 40, solar: 3 },
        ],
        { hidden: true },
      )

      await pointAt(rendered, 195, 50)

      expect(rendered.chart.activeIndex()).toBeNull()
    })

    it('throws in a chart with a band per datum, such as the bar chart', async () => {
      // Angular reports what a render throws, as well as rejecting it.
      const report = spyOn(console, 'error')

      await expectAsync(
        renderChart(`
          <mira-bar-chart [data]="[{ day: 1, solar: 2 }]">
            <mira-x-axis type="number" dataKey="day" />
            <mira-bar dataKey="solar" />
          </mira-bar-chart>
        `),
      ).toBeRejectedWithError(
        'A chart with a band per datum, such as <mira-bar-chart>, lays its data out by category: give its <mira-x-axis> no type="number".',
      )
      expect(report).toHaveBeenCalled()
    })

    it('places data that come after none, and a datum added within the span', async () => {
      const data = signal<object[]>([])
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data()" [width]="400" [height]="200">
            <mira-x-axis type="number" dataKey="day" />
          </mira-line-chart>
        `,
        { data },
      )

      data.set([{ day: 0 }, { day: 10 }])
      await rendered.fixture.whenStable()

      expect(rendered.chart.positions()).toEqual([10, 380])

      data.set([{ day: 0 }, { day: 10 }, { day: 5 }])
      await rendered.fixture.whenStable()

      expect(rendered.chart.positions()).toEqual([10, 380, 195])
    })

    it('keeps a move going as the x axis is given new ticks', async () => {
      const data = signal<object[]>([
        { day: 0, solar: 10 },
        { day: 10, solar: 20 },
      ])
      const ticks = signal([0, 5, 10])
      const rendered = await renderChart(
        `
          <mira-line-chart
            [data]="data()"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-x-axis type="number" dataKey="day" [ticks]="ticks()" />
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { data, ticks },
      )

      data.set([
        { day: 0, solar: 15 },
        { day: 10, solar: 25 },
      ])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const progress = rendered.chart.animationProgress()

      // The same ticks in a new list, as a template's call can give each
      // check, and then other ticks: the series stay where they are.
      ticks.set([0, 5, 10])
      await rendered.fixture.whenStable()
      ticks.set([0, 2, 4, 6, 8, 10])
      await rendered.fixture.whenStable()

      expect(progress).toBeLessThan(1)
      expect(rendered.chart.animationProgress()).toBe(progress)
      expect(chartElementOf(rendered).getAnimations().length).toBe(1)
    })

    it('puts the series in place at once as the x axis takes another dataKey, in the middle of a move too', async () => {
      const data = signal<object[]>([
        { day: 0, week: 40, solar: 10 },
        { day: 10, week: 20, solar: 20 },
      ])
      const dataKey = signal('day')
      const rendered = await renderChart(
        `
          <mira-line-chart
            [data]="data()"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-x-axis type="number" [dataKey]="dataKey()" />
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { data, dataKey },
      )

      data.set([
        { day: 0, week: 40, solar: 15 },
        { day: 10, week: 20, solar: 25 },
      ])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      // The places along x alone change: the spans, the y scale and the size
      // stay as they are.
      dataKey.set('week')
      await rendered.fixture.whenStable()

      expect(rendered.chart.positions()).toEqual([380, 10])
      expect(rendered.chart.animationProgress()).toBe(1)
      expect(chartElementOf(rendered).getAnimations()).toEqual([])
    })
  })

  describe('pointer', () => {
    // A plot from 10 to 380 across the svg and from 10 to 160 down it, with a
    // datum at 10, 195 and 380.
    const template = `
      <mira-line-chart [data]="data()" [width]="400" [height]="200">
        <mira-x-axis dataKey="hour" />
        <mira-line dataKey="solar" />
      </mira-line-chart>
    `
    const day = [
      { hour: '06', solar: 3 },
      { hour: '12', solar: 87 },
      { hour: '18', solar: 40 },
    ]

    function render(data: object[] = day): ReturnType<typeof renderChart> {
      return renderChart(template, { data: signal(data) })
    }

    it('makes the datum nearest the pointer along x the active one', async () => {
      const rendered = await render()

      await pointAt(rendered, 260, 50)

      expect(rendered.chart.pointer()).toEqual({ x: 260, y: 50 })
      expect(rendered.chart.activeIndex()).toBe(1)
      expect(rendered.chart.active()).toEqual({
        index: 1,
        datum: day[1],
        position: 195,
        label: '12',
      })
    })

    it('takes the datum before on a tie, with the pointer halfway between two', async () => {
      const rendered = await render()

      await pointAt(rendered, 102.5, 50)

      expect(rendered.chart.pointer()).toEqual({ x: 102.5, y: 50 })
      expect(rendered.chart.activeIndex()).toBe(0)

      await pointAt(rendered, 287.5, 50)

      expect(rendered.chart.activeIndex()).toBe(1)
    })

    it('finds a datum without a value too: on categories, it is a place on the axis', async () => {
      const rendered = await render([
        { hour: '06', solar: 3 },
        { hour: '12' },
        { hour: '18', solar: 40 },
      ])

      await pointAt(rendered, 195, 50)

      expect(rendered.chart.activeIndex()).toBe(1)
    })

    it('has no active datum while the pointer is off the plot', async () => {
      const rendered = await render()

      for (const [x, y] of [
        [5, 50],
        [390, 50],
        [195, 5],
        [195, 175],
      ]) {
        await pointAt(rendered, x, y)

        expect(rendered.chart.active()).withContext(`${x}, ${y}`).toBeNull()
      }
    })

    it('counts the edges of the plot as on it', async () => {
      const rendered = await render()

      await pointAt(rendered, 10, 10)

      expect(rendered.chart.activeIndex()).toBe(0)

      await pointAt(rendered, 380, 160)

      expect(rendered.chart.activeIndex()).toBe(2)
    })

    it('takes a press as well as a move', async () => {
      const rendered = await render()

      await pointAt(rendered, 380, 50, 'pointerdown')

      expect(rendered.chart.activeIndex()).toBe(2)
    })

    it('has no pointer and no active datum once the pointer leaves', async () => {
      const rendered = await render()

      await pointAt(rendered, 195, 50)
      await leave(rendered)

      expect(rendered.chart.pointer()).toBeNull()
      expect(rendered.chart.active()).toBeNull()
    })

    it('takes the pointer in the svg px of a chart that CSS scales', async () => {
      const rendered = await renderChart(
        `
          <div style="transform: scale(2); transform-origin: 0 0">
            <mira-line-chart [data]="day" [width]="400" [height]="200">
              <mira-x-axis dataKey="hour" />
              <mira-line dataKey="solar" />
            </mira-line-chart>
          </div>
        `,
        { day },
      )

      await pointAt(rendered, 260, 50)

      expect(rendered.chart.pointer()).toEqual({ x: 260, y: 50 })
      expect(rendered.chart.activeIndex()).toBe(1)
    })

    it('follows the data under a pointer that stays put', async () => {
      const data = signal<object[]>(day)
      const rendered = await renderChart(template, { data })

      // The nearest of 10, 195 and 380, then of 10, 102.5, 195, 287.5 and 380.
      await pointAt(rendered, 290, 50)

      expect(rendered.chart.activeIndex()).toBe(2)

      data.set([...day, ...day.slice(1)])
      await rendered.fixture.whenStable()

      expect(rendered.chart.activeIndex()).toBe(3)
    })

    it('places a pointer that stays put again when the chart resizes under it', async () => {
      // The chart is centered: as it narrows, its left edge moves right, from
      // 100px to 200px, out from under a pointer at its first datum.
      const width = signal(400)
      const rendered = await renderChart(
        `
          <div style="width: 600px">
            <div style="margin: 0 auto" [style.width.px]="width()">
              <mira-line-chart [data]="day" [height]="100" />
            </div>
          </div>
        `,
        { width, day },
      )

      await pointAt(rendered, 10, 50)

      expect(rendered.chart.activeIndex()).toBe(0)

      width.set(200)
      await nextFrame(rendered)

      expect(rendered.chart.pointer()?.x).toBe(-90)
      expect(rendered.chart.activeIndex()).toBeNull()
    })

    it('keeps no pointer when the chart resizes after the pointer has left', async () => {
      const width = signal(400)
      const rendered = await renderChart(
        `
          <div style="height: 100px" [style.width.px]="width()">
            <mira-line-chart [data]="day" />
          </div>
        `,
        { width, day },
      )

      await pointAt(rendered, 195, 50)
      await leave(rendered)
      width.set(300)
      await nextFrame(rendered)

      expect(rendered.chart.pointer()).toBeNull()
    })

    // Neither its size nor the pointer reaches a chart that's gone: nothing
    // the page keeps holds on to it.
    it('stops watching its size and the pointer once it is destroyed', async () => {
      const { fixture } = await renderChart('<mira-line-chart />')
      const disconnect = spyOn(
        ResizeObserver.prototype,
        'disconnect',
      ).and.callThrough()
      const abort = spyOn(AbortController.prototype, 'abort').and.callThrough()

      fixture.destroy()

      expect(disconnect).toHaveBeenCalledTimes(1)
      expect(abort).toHaveBeenCalledTimes(1)
    })
  })

  describe('animation', () => {
    // A line chart that moves its series for `duration`, set on the chart,
    // which goes before the host's 0s.
    async function render({ duration = '1000ms', animated = true } = {}) {
      const data = signal<object[]>([{ solar: 10 }, { solar: 20 }])
      const width = signal(400)
      const margin = signal({})
      const tickCount = signal(5)
      const isAnimated = signal(animated)
      const rendered = await renderChart(
        `
          <mira-line-chart
            [data]="data()"
            [width]="width()"
            [height]="200"
            [animated]="animated()"
            [margin]="margin()"
            [style.--mira-animation-duration]="duration"
          >
            <mira-y-axis [tickCount]="tickCount()" />
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { data, width, margin, tickCount, animated: isAnimated, duration },
      )

      return {
        ...rendered,
        data,
        width,
        margin,
        tickCount,
        animated: isAnimated,
      }
    }

    // The animations the chart plays on its element.
    function animationsOf(rendered: RenderedChart): Animation[] {
      return chartElementOf(rendered).getAnimations()
    }

    it('moves nothing on its first render', async () => {
      const rendered = await render()

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('starts a move at 0 as the data changes, and takes --mira-animation-duration to end it at 1', async () => {
      const rendered = await render()

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(0)
      expect(animationsOf(rendered).length).toBe(1)
      expect(animationsOf(rendered)[0].effect?.getTiming().duration).toBe(1000)

      await moveTo(rendered, 500)

      expect(rendered.chart.animationProgress()).toBe(0.5)

      await moveTo(rendered, 'end')

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('draws the series where they go with its move paused at its very end', async () => {
      const rendered = await render()

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 1000)

      expect(rendered.chart.animationProgress()).toBe(1)
    })

    it('eases the move in and out: slow at its start and at its end', async () => {
      const rendered = await render()

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 250)

      expect(rendered.chart.animationProgress()).toBeCloseTo(0.1292, 4)

      await moveTo(rendered, 750)

      expect(rendered.chart.animationProgress()).toBeCloseTo(0.8708, 4)
    })

    it('takes a duration in seconds too', async () => {
      const rendered = await render({ duration: '0.25s' })

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()

      expect(animationsOf(rendered)[0].effect?.getTiming().duration).toBe(250)
    })

    it('takes 500ms where --mira-animation-duration is unset', async () => {
      const rendered = await render({ duration: 'initial' })

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()

      expect(animationsOf(rendered)[0].effect?.getTiming().duration).toBe(500)
    })

    it('starts a new move as the data changes in the middle of one, and ends the old one', async () => {
      const rendered = await render()

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)
      rendered.data.set([{ solar: 15 }, { solar: 25 }])
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(0)
      expect(animationsOf(rendered).length).toBe(1)
      expect(animationsOf(rendered)[0].playState).toBe('running')

      // A frame past the new move's end, where the old one would draw again.
      await moveTo(rendered, 'end')
      await nextFrame(rendered)

      expect(rendered.chart.animationProgress()).toBe(1)
    })

    it('asks for no frames once its move ends', async () => {
      const rendered = await render()

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 'end')

      const frames = spyOn(window, 'requestAnimationFrame').and.callThrough()

      // A few frames' time, waited without asking for one.
      await new Promise((resolve) => setTimeout(resolve, 100))

      expect(frames).not.toHaveBeenCalled()
    })

    it('puts the series where they go, and asks for no frames after, as its move is cancelled from outside', async () => {
      const rendered = await render()

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()
      await nextFrame(rendered)

      // As a page that stops all of its animations would.
      animationsOf(rendered).forEach((animation) => animation.cancel())
      await nextFrame(rendered)

      expect(rendered.chart.animationProgress()).toBe(1)

      const frames = spyOn(window, 'requestAnimationFrame').and.callThrough()

      // A few frames' time, waited without asking for one.
      await new Promise((resolve) => setTimeout(resolve, 100))

      expect(frames).not.toHaveBeenCalled()
    })

    it('puts the series in place at once as the y axis asks for another count of ticks, in the middle of a move too', async () => {
      const rendered = await render()

      rendered.data.set([{ solar: 10 }, { solar: 23 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const top = rendered.chart.yScale().ticks.at(-1)?.value

      // The y scale alone changes: the spans, the x positions and the size
      // stay as they are.
      rendered.tickCount.set(2)
      await rendered.fixture.whenStable()

      expect(rendered.chart.yScale().ticks.at(-1)?.value).not.toBe(top)
      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('puts the series in place at once as its margin changes', async () => {
      const rendered = await render()

      rendered.margin.set({ top: 40 })
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    for (const position of ['bottom', 'right']) {
      it(`moves nothing as its legend at the ${position} takes its room after the first render`, async () => {
        const rendered = await renderChart(
          `
            <mira-line-chart
              [data]="data"
              [width]="400"
              [height]="200"
              style="--mira-animation-duration: 1000ms"
            >
              <mira-line dataKey="solar" />
              <mira-legend position="${position}" />
            </mira-line-chart>
          `,
          { data: [{ solar: 10 }, { solar: 20 }] },
        )

        await nextFrame(rendered)

        expect(rendered.chart.animationProgress()).toBe(1)
        expect(animationsOf(rendered)).toEqual([])
      })
    }

    it('puts the series where they go at once as animated turns off in the middle of a move, and keeps them there as it turns on again', async () => {
      const rendered = await render()

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)
      rendered.animated.set(false)
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])

      rendered.animated.set(true)
      await nextFrame(rendered)

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('gives what its parts animate in CSS no time with animated off', async () => {
      const rendered = await render({ animated: false })
      const durationOf = (): string =>
        getComputedStyle(chartElementOf(rendered))
          .getPropertyValue('--_mira-animation-duration')
          .trim()

      expect(durationOf()).toBe('0s')

      rendered.animated.set(true)
      await rendered.fixture.whenStable()

      expect(durationOf()).toBe('1000ms')
    })

    it('moves nothing with animated off', async () => {
      const rendered = await render({ animated: false })

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('takes animated up as the data next changes, and starts no move as it turns', async () => {
      const rendered = await render()

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 'end')
      rendered.animated.set(false)
      await rendered.fixture.whenStable()
      rendered.animated.set(true)
      await rendered.fixture.whenStable()

      expect(animationsOf(rendered)).toEqual([])

      rendered.animated.set(false)
      await rendered.fixture.whenStable()
      rendered.data.set([{ solar: 15 }, { solar: 25 }])
      await rendered.fixture.whenStable()

      expect(animationsOf(rendered)).toEqual([])
    })

    it('moves nothing with --mira-animation-duration at 0s', async () => {
      const rendered = await render({ duration: '0s' })

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('takes the duration from the theme, which makes it 0s for a reader who asks for reduced motion', async () => {
      const rendered = await render()

      // The theme's own property, as its reduced-motion rule sets it.
      chartElementOf(rendered).style.setProperty(
        '--_mira-animation-duration',
        '0s',
      )
      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('moves nothing on the server, where its progress stays 1', async () => {
      TestBed.configureTestingModule({
        providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
      })

      const rendered = await render()

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('moves nothing where the page has no animate(), as in a test DOM', async () => {
      const rendered = await render()

      Object.defineProperty(chartElementOf(rendered), 'animate', {
        value: undefined,
      })
      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(1)
    })

    it('moves nothing as the data changes along with its size, as it may on its first frames', async () => {
      const rendered = await render()

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      rendered.width.set(300)
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('moves nothing as it resizes, and moves again as the data next changes', async () => {
      const rendered = await render()

      rendered.width.set(300)
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()

      expect(animationsOf(rendered).length).toBe(1)
    })

    it('ends its move as it goes, and asks for no frames after it', async () => {
      const rendered = await render()

      rendered.data.set([{ solar: 30 }, { solar: 5 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const [animation] = animationsOf(rendered)

      rendered.fixture.destroy()

      // From after it's gone: the page asks for one as the chart goes. Then a
      // few frames' time, waited without asking for one.
      const frames = spyOn(window, 'requestAnimationFrame').and.callThrough()

      await new Promise((resolve) => setTimeout(resolve, 100))

      expect(animation.playState).toBe('idle')
      expect(frames).not.toHaveBeenCalled()
    })
  })
})
