import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'

import {
  type RenderedChart,
  leave,
  moveTo,
  nextFrame,
  pointAt,
  paintsOver,
  renderChart,
} from '../../spec-helpers/chart'
import { linePath } from '../core/utils/path'
import { pointsBetween } from '../core/utils/tween'

// The centers and radii of the circles of a class, in the order of the svg.
function circles(
  svg: SVGSVGElement,
  name: string,
): Array<{ x: number; y: number; r: number }> {
  return Array.from(svg.querySelectorAll(`circle.${name}`), (circle) => ({
    x: Number(circle.getAttribute('cx')),
    y: Number(circle.getAttribute('cy')),
    r: Number(circle.getAttribute('r')),
  }))
}

function centers(
  svg: SVGSVGElement,
  name: string,
): Array<{ x: number; y: number }> {
  return circles(svg, name).map(({ x, y }) => ({ x, y }))
}

// The circles of a class themselves, in the order of the svg.
function circlesOf(svg: SVGSVGElement, name: string): SVGCircleElement[] {
  return Array.from(svg.querySelectorAll(`circle.${name}`))
}

function curveOf(svg: SVGSVGElement): SVGPathElement | null {
  return svg.querySelector('path.mira-line-curve')
}

describe('MiraLine', () => {
  const day = [
    { hour: '06', solar: 3 },
    { hour: '12', solar: 87 },
    { hour: '18', solar: 40 },
  ]

  // Renders `line` in a 400 by 200 line chart of `data`, in a div with
  // `style`, for what the chart inherits, such as its colors.
  function render(
    line = '<mira-line dataKey="solar" />',
    data: object[] = day,
    style = '',
  ): Promise<RenderedChart> {
    return renderChart(
      `
        <div [style]="style">
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            ${line}
          </mira-line-chart>
        </div>
      `,
      { data, style },
    )
  }

  // Where the chart puts a value: at its datum's x, and at the value's y.
  function at(
    { chart }: RenderedChart,
    index: number,
    value: number,
  ): { x: number; y: number } {
    return { x: chart.positions()[index]!, y: chart.yScale()(value) }
  }

  it('draws a line through its values, a point per datum', async () => {
    const rendered = await render()

    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(
        [at(rendered, 0, 3), at(rendered, 1, 87), at(rendered, 2, 40)],
        'linear',
      ),
    )
  })

  it('draws the values under its own dataKey', async () => {
    const rendered = await render(
      '<mira-line dataKey="usage" name="Usage" />',
      [
        { solar: 3, usage: 10 },
        { solar: 87, usage: 40 },
      ],
    )

    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath([at(rendered, 0, 10), at(rendered, 1, 40)], 'linear'),
    )
  })

  it('draws on the right y scale with yAxis="right", its dots and its bigger dot too, beside a line on the left', async () => {
    const rendered = await render(
      `
        <mira-line dataKey="usage" />
        <mira-line dataKey="price" yAxis="right" />
      `,
      [
        { usage: 410, price: 0.31 },
        { usage: 380, price: 0.24 },
        { usage: 360, price: 0.27 },
      ],
    )
    const { chart, svg } = rendered
    const usages = [410, 380, 360].map((usage, index) =>
      at(rendered, index, usage),
    )
    const prices = [0.31, 0.24, 0.27].map((price, index) => ({
      x: chart.positions()[index]!,
      y: chart.rightYScale()(price),
    }))
    const [left, right] = Array.from(
      svg.querySelectorAll('path.mira-line-curve'),
    )

    expect(left.getAttribute('d')).toBe(linePath(usages, 'linear'))
    expect(right.getAttribute('d')).toBe(linePath(prices, 'linear'))
    expect(centers(svg, 'mira-line-dot').slice(3)).toEqual(prices)

    await pointAt(rendered, 200, 100)

    expect(centers(svg, 'mira-active-dot')[1]).toEqual(prices[1])
  })

  it('breaks where a datum has no number to plot: none, null, NaN or text', async () => {
    const rendered = await render('<mira-line dataKey="solar" />', [
      { solar: 3 },
      {},
      { solar: 40 },
      { solar: null },
      { solar: 20 },
      { solar: NaN },
      { solar: 10 },
      { solar: '87' },
      { solar: 30 },
    ])

    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(
        [
          at(rendered, 0, 3),
          null,
          at(rendered, 2, 40),
          null,
          at(rendered, 4, 20),
          null,
          at(rendered, 6, 10),
          null,
          at(rendered, 8, 30),
        ],
        'linear',
      ),
    )
  })

  it('breaks where a datum has no place along a number axis', async () => {
    const { chart, svg } = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-x-axis type="number" dataKey="day" />
          <mira-line dataKey="solar" />
        </mira-line-chart>
      `,
      {
        data: [
          { day: 0, solar: 3 },
          { day: 10, solar: 40 },
          { solar: 20 },
          { day: 30, solar: 10 },
          { day: 40, solar: 30 },
        ],
      },
    )
    const at = (day: number, value: number): { x: number; y: number } => ({
      x: chart.xScale()(day),
      y: chart.yScale()(value),
    })

    expect(curveOf(svg)?.getAttribute('d')).toBe(
      linePath([at(0, 3), at(10, 40), null, at(30, 10), at(40, 30)], 'linear'),
    )
  })

  it('runs on over the data without a value with connectGaps', async () => {
    const rendered = await render('<mira-line dataKey="solar" connectGaps />', [
      { solar: 3 },
      {},
      { solar: 40 },
      { solar: null },
      { solar: 20 },
    ])

    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(
        [at(rendered, 0, 3), at(rendered, 2, 40), at(rendered, 4, 20)],
        'linear',
      ),
    )
  })

  it('draws a whole line for each series from rows of each, with connectGaps on a number axis', async () => {
    const { chart, svg } = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-x-axis type="number" dataKey="minute" />
          <mira-line dataKey="indoor" connectGaps />
          <mira-line dataKey="outdoor" connectGaps />
        </mira-line-chart>
      `,
      {
        data: [
          { minute: 0, indoor: 19 },
          { minute: 90, outdoor: 2 },
          { minute: 180, indoor: 18.6 },
          { minute: 300, outdoor: 1.4 },
          { minute: 360, indoor: 18.4 },
        ],
      },
    )
    const at = (minute: number, value: number): { x: number; y: number } => ({
      x: chart.xScale()(minute),
      y: chart.yScale()(value),
    })
    const [indoor, outdoor] = Array.from(
      svg.querySelectorAll('path.mira-line-curve'),
      (path) => path.getAttribute('d'),
    )

    expect(indoor).toBe(
      linePath([at(0, 19), at(180, 18.6), at(360, 18.4)], 'linear'),
    )
    expect(outdoor).toBe(linePath([at(90, 2), at(300, 1.4)], 'linear'))
  })

  it('plots zero as a value, not a gap', async () => {
    const rendered = await render('<mira-line dataKey="solar" />', [
      { solar: 2 },
      { solar: 0 },
      { solar: 3 },
    ])

    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(
        [at(rendered, 0, 2), at(rendered, 1, 0), at(rendered, 2, 3)],
        'linear',
      ),
    )
  })

  it('draws a smooth curve with curve="monotone"', async () => {
    const rendered = await render(
      '<mira-line dataKey="solar" curve="monotone" />',
    )

    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(
        [at(rendered, 0, 3), at(rendered, 1, 87), at(rendered, 2, 40)],
        'monotone',
      ),
    )
  })

  it("draws in the palette's first color by default: the line, its dots and its bigger dot", async () => {
    const rendered = await render()

    await pointAt(rendered, 200, 100)

    const curve = curveOf(rendered.svg) as Element
    const fills = (name: string): Array<string | null> =>
      circlesOf(rendered.svg, name).map((dot) => dot.getAttribute('fill'))

    expect([
      curve.getAttribute('stroke'),
      ...fills('mira-line-dot'),
      ...fills('mira-active-dot'),
    ]).toEqual(new Array(5).fill('var(--_mira-palette-color-1)'))
    expect(getComputedStyle(curve).stroke).toBe('rgb(37, 125, 224)')
  })

  it('draws a stroke 2px wide, and fills nothing', async () => {
    const { svg } = await render()
    const style = getComputedStyle(curveOf(svg) as Element)

    expect(style.fill).toBe('none')
    expect(style.strokeWidth).toBe('2px')
  })

  it('draws the line, and a dot on each value, in its stroke', async () => {
    const rendered = await render(
      '<mira-line dataKey="solar" stroke="#d97706" />',
      [{ solar: 3 }, { solar: null }, { solar: 40 }],
    )

    expect(curveOf(rendered.svg)?.getAttribute('stroke')).toBe('#d97706')
    expect(centers(rendered.svg, 'mira-line-dot')).toEqual([
      at(rendered, 0, 3),
      at(rendered, 2, 40),
    ])
    expect(
      Array.from(rendered.svg.querySelectorAll('circle.mira-line-dot'), (dot) =>
        dot.getAttribute('fill'),
      ),
    ).toEqual(['#d97706', '#d97706'])
  })

  it('draws no dots with dot="false", but still the bigger dot under the pointer', async () => {
    const rendered = await render('<mira-line dataKey="solar" dot="false" />')

    expect(circles(rendered.svg, 'mira-line-dot')).toEqual([])

    await pointAt(rendered, 200, 100)

    expect(centers(rendered.svg, 'mira-active-dot')).toEqual([
      at(rendered, 1, 87),
    ])
  })

  it('keeps each dot with its datum, as values change places, come along or go missing', async () => {
    const data = signal<object[]>(day)
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="data()" [width]="400" [height]="200">
          <mira-line dataKey="solar" />
        </mira-line-chart>
      `,
      { data },
    )
    const dots = (): SVGCircleElement[] =>
      circlesOf(rendered.svg, 'mira-line-dot')
    // The very elements, in order: toEqual would compare their markup.
    const same = (actual: Element[], expected: Element[]): boolean =>
      actual.length === expected.length &&
      actual.every((element, index) => element === expected[index])
    const [first, second, third] = dots()

    // The values change places.
    data.set([{ solar: 87 }, { solar: 3 }, { solar: 40 }])
    await rendered.fixture.whenStable()

    expect(same(dots(), [first, second, third]))
      .withContext('values that change places')
      .toBeTrue()

    // Each datum's x changes.
    data.set([{ solar: 87 }, { solar: 3 }, { solar: 40 }, { solar: 20 }])
    await rendered.fixture.whenStable()

    const fourth = dots()[3]

    expect(same(dots(), [first, second, third, fourth]))
      .withContext('a datum that comes along')
      .toBeTrue()

    data.set([{ solar: null }, { solar: 3 }, { solar: 40 }, { solar: 20 }])
    await rendered.fixture.whenStable()

    expect(same(dots(), [second, third, fourth]))
      .withContext('a value that goes missing')
      .toBeTrue()
  })

  it('draws again as the data changes', async () => {
    const data = signal<object[]>(day)
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="data()" [width]="400" [height]="200">
          <mira-line dataKey="solar" />
        </mira-line-chart>
      `,
      { data },
    )

    data.set([{ solar: 50 }, { solar: 10 }])
    await rendered.fixture.whenStable()

    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath([at(rendered, 0, 50), at(rendered, 1, 10)], 'linear'),
    )
  })

  it('draws again as its dataKey changes', async () => {
    // The same values the other way round, so the y scale stays as it was.
    const key = signal('solar')
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-line [dataKey]="key()" />
        </mira-line-chart>
      `,
      {
        data: [
          { solar: 3, usage: 87 },
          { solar: 87, usage: 3 },
        ],
        key,
      },
    )

    key.set('usage')
    await rendered.fixture.whenStable()

    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath([at(rendered, 0, 87), at(rendered, 1, 3)], 'linear'),
    )
  })

  describe('under the pointer', () => {
    it('marks the value with a dot bigger than its own, in its stroke', async () => {
      const rendered = await render(
        '<mira-line dataKey="solar" stroke="#d97706" />',
      )

      await pointAt(rendered, 200, 100)

      const [dot] = circles(rendered.svg, 'mira-line-dot')
      const [active] = circles(rendered.svg, 'mira-active-dot')

      expect({ x: active.x, y: active.y }).toEqual(at(rendered, 1, 87))
      expect(active.r).toBeGreaterThan(dot.r)
      expect(
        rendered.svg.querySelector('.mira-active-dot')?.getAttribute('fill'),
      ).toBe('#d97706')
    })

    it('draws the bigger dot over its line and its dots', async () => {
      const rendered = await render()

      await pointAt(rendered, 200, 100)

      const [active] = circlesOf(rendered.svg, 'mira-active-dot')
      const shapes = [
        curveOf(rendered.svg) as Element,
        ...circlesOf(rendered.svg, 'mira-line-dot'),
      ]

      expect(shapes.length).toBe(4)
      expect(shapes.every((shape) => paintsOver(active, shape))).toBeTrue()
      expect(shapes.some((shape) => paintsOver(shape, active))).toBeFalse()
    })

    it('draws the bigger dot and its halo over a line written after it', async () => {
      const rendered = await render(
        `
          <mira-line dataKey="solar" stroke="#d97706" />
          <mira-line dataKey="usage" stroke="#3b82f6" />
        `,
        [
          { solar: 3, usage: 40 },
          { solar: 87, usage: 87 },
          { solar: 40, usage: 3 },
        ],
      )

      await pointAt(rendered, 200, 100)

      const solar = ['mira-active-dot-halo', 'mira-active-dot'].map((name) =>
        rendered.svg.querySelector(`.${name}[fill="#d97706"]`),
      )
      const usage = [
        rendered.svg.querySelector('.mira-line-curve[stroke="#3b82f6"]'),
        ...rendered.svg.querySelectorAll('.mira-line-dot[fill="#3b82f6"]'),
      ]

      expect(solar.every((shape) => shape !== null)).toBeTrue()
      expect(usage.length).toBe(4)
      // Each line marks its value in its own color.
      expect(
        Array.from(rendered.svg.querySelectorAll('.mira-active-dot'), (dot) =>
          dot.getAttribute('fill'),
        ),
      ).toEqual(['#d97706', '#3b82f6'])

      for (const mark of solar as Element[]) {
        for (const shape of usage as Element[]) {
          expect(paintsOver(mark, shape))
            .withContext(`${mark.getAttribute('class')} over usage`)
            .toBeTrue()
          expect(paintsOver(shape, mark))
            .withContext(`usage over ${mark.getAttribute('class')}`)
            .toBeFalse()
        }
      }
    })

    it('marks nothing where the line has no value', async () => {
      const rendered = await render('<mira-line dataKey="solar" />', [
        { solar: 3 },
        { solar: null },
        { solar: 40 },
      ])

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)
      expect(circles(rendered.svg, 'mira-active-dot')).toEqual([])
      expect(circles(rendered.svg, 'mira-active-dot-halo')).toEqual([])
    })

    it('marks nothing with activeDot="false", but still draws the dots', async () => {
      const rendered = await render(
        '<mira-line dataKey="solar" activeDot="false" />',
      )

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)
      expect(circles(rendered.svg, 'mira-active-dot')).toEqual([])
      expect(circles(rendered.svg, 'mira-active-dot-halo')).toEqual([])
      expect(circles(rendered.svg, 'mira-line-dot').length).toBe(3)
    })

    it('marks nothing once the pointer leaves', async () => {
      const rendered = await render()

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)

      await leave(rendered)

      expect(circles(rendered.svg, 'mira-active-dot')).toEqual([])
      expect(circles(rendered.svg, 'mira-active-dot-halo')).toEqual([])
    })
  })

  describe('in a stack', () => {
    // The two lines' curves, in the order of the svg.
    function curves(svg: SVGSVGElement): Array<string | null> {
      return Array.from(svg.querySelectorAll('path.mira-line-curve'), (path) =>
        path.getAttribute('d'),
      )
    }

    // The centers of the dots in `stroke`.
    function dotsIn(
      svg: SVGSVGElement,
      stroke: string,
    ): Array<{ x: number; y: number }> {
      return Array.from(
        svg.querySelectorAll(`circle.mira-line-dot[fill="${stroke}"]`),
        (dot) => ({
          x: Number(dot.getAttribute('cx')),
          y: Number(dot.getAttribute('cy')),
        }),
      )
    }

    const lines = `
      <mira-line dataKey="solar" stackId="power" stroke="#d97706" />
      <mira-line dataKey="usage" stackId="power" stroke="#3b82f6" />
    `

    it('runs through the ends of its values, on the line before it', async () => {
      const rendered = await render(lines, [
        { solar: 3, usage: 10 },
        { solar: 87, usage: 40 },
      ])

      expect(curves(rendered.svg)[1]).toBe(
        linePath([at(rendered, 0, 13), at(rendered, 1, 127)], 'linear'),
      )
      expect(dotsIn(rendered.svg, '#3b82f6')).toEqual([
        at(rendered, 0, 13),
        at(rendered, 1, 127),
      ])
    })

    it('breaks where it has no value, as it does alone, while the line after it rests on the one before', async () => {
      const rendered = await render(
        `
          ${lines}
          <mira-line dataKey="wind" stackId="power" stroke="#059669" />
        `,
        [
          { solar: 3, usage: 10, wind: 5 },
          { solar: 87, wind: 5 },
          { solar: 40, usage: 20, wind: 5 },
        ],
      )
      const [, usage, wind] = curves(rendered.svg)

      expect(usage).toBe(
        linePath([at(rendered, 0, 13), null, at(rendered, 2, 60)], 'linear'),
      )
      expect(dotsIn(rendered.svg, '#3b82f6')).toEqual([
        at(rendered, 0, 13),
        at(rendered, 2, 60),
      ])
      expect(wind).toBe(
        linePath(
          [at(rendered, 0, 18), at(rendered, 1, 92), at(rendered, 2, 65)],
          'linear',
        ),
      )
    })

    it('breaks where it has no value with connectGaps too', async () => {
      const rendered = await render(
        `
          <mira-line dataKey="solar" stackId="power" />
          <mira-line dataKey="usage" stackId="power" connectGaps />
        `,
        [{ solar: 3, usage: 10 }, { solar: 87 }, { solar: 40, usage: 20 }],
      )
      const [, usage] = curves(rendered.svg)

      expect(usage).toBe(
        linePath([at(rendered, 0, 13), null, at(rendered, 2, 60)], 'linear'),
      )
    })

    it('marks nothing under the pointer where it has no value', async () => {
      const rendered = await render(lines, [
        { solar: 3, usage: 10 },
        { solar: 87 },
        { solar: 40, usage: 20 },
      ])

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)
      expect(centers(rendered.svg, 'mira-active-dot')).toEqual([
        at(rendered, 1, 87),
      ])
    })

    it('draws nothing with no value at all', async () => {
      const rendered = await render(`
        <mira-line dataKey="solar" stackId="power" stroke="#d97706" />
        <mira-line dataKey="nothing" stackId="power" stroke="#3b82f6" />
      `)

      expect(curves(rendered.svg)[1]).toBe('')
      expect(dotsIn(rendered.svg, '#3b82f6')).toEqual([])
    })
  })

  describe('as it comes into the chart', () => {
    // solar, with its dots, in a 400 by 200 line chart whose animations take
    // a second.
    async function renderDrawing({ animated = true } = {}) {
      const rows = signal<object[]>([
        { solar: 10 },
        { solar: 30 },
        { solar: 20 },
      ])
      const hidden = signal(false)
      const isAnimated = signal(animated)
      const duration = signal('1000ms')
      const rendered = await renderChart(
        `
          <mira-line-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            [animated]="animated()"
            [style.--mira-animation-duration]="duration()"
          >
            <mira-line dataKey="solar" [hidden]="hidden()" />
          </mira-line-chart>
        `,
        { rows, hidden, animated: isAnimated, duration },
      )

      return { ...rendered, rows, hidden, animated: isAnimated, duration }
    }

    // What the curve plays in CSS, its drawing in, while it's under way.
    function drawingOf(svg: SVGSVGElement): Animation[] {
      return curveOf(svg)?.getAnimations() ?? []
    }

    it("draws in along its path on the chart's first render, over --mira-animation-duration", async () => {
      const rendered = await renderDrawing()
      const curve = curveOf(rendered.svg) as SVGPathElement
      const [drawing] = drawingOf(rendered.svg)

      expect(drawing.effect?.getTiming().duration).toBe(1000)

      // Its length counts as 1: eased in and out, about an eighth of it is
      // drawn at a quarter of the duration, and half of it at half.
      drawing.pause()
      drawing.currentTime = 250

      expect(curve.getAttribute('pathLength')).toBe('1')
      expect(getComputedStyle(curve).strokeDasharray).toBe('1px')
      expect(parseFloat(getComputedStyle(curve).strokeDashoffset)).toBeCloseTo(
        0.8708,
        3,
      )

      drawing.currentTime = 500

      expect(getComputedStyle(curve).strokeDashoffset).toBe('0.5px')

      // One dash all along, the line's length.
      drawing.currentTime = 750

      expect(getComputedStyle(curve).strokeDasharray).toBe('1px')

      drawing.finish()

      expect(getComputedStyle(curve).strokeDasharray).toBe('none')
      expect(drawingOf(rendered.svg)).toEqual([])
    })

    it('keeps drawing in, frame after frame, until it has drawn in', async () => {
      const rendered = await renderDrawing()

      await nextFrame(rendered)
      await nextFrame(rendered)

      expect(drawingOf(rendered.svg).length).toBe(1)
      expect(curveOf(rendered.svg)?.getAttribute('pathLength')).toBe('1')
    })

    it('shows its dots at once, as the line draws in through them', async () => {
      const rendered = await renderDrawing()
      const dots = circlesOf(rendered.svg, 'mira-line-dot')

      expect(drawingOf(rendered.svg).length).toBe(1)
      expect(dots.length).toBe(3)
      expect(dots.flatMap((dot) => dot.getAnimations())).toEqual([])
    })

    it('draws in again as it is shown again', async () => {
      const rendered = await renderDrawing()

      // Drawn in, which it has given up by the next frame.
      drawingOf(rendered.svg)[0].finish()
      await nextFrame(rendered)
      rendered.hidden.set(true)
      await rendered.fixture.whenStable()
      rendered.hidden.set(false)
      await rendered.fixture.whenStable()

      expect(drawingOf(rendered.svg).length).toBe(1)
    })

    it('draws in no more as its values change', async () => {
      const rendered = await renderDrawing()

      drawingOf(rendered.svg)[0].finish()
      rendered.rows.set([{ solar: 30 }, { solar: 10 }, { solar: 40 }])
      await rendered.fixture.whenStable()

      expect(drawingOf(rendered.svg)).toEqual([])
    })

    it('draws in no more as the duration grows after it has drawn in', async () => {
      const rendered = await renderDrawing()

      drawingOf(rendered.svg)[0].finish()
      await nextFrame(rendered)
      rendered.duration.set('3000ms')
      await nextFrame(rendered)

      expect(drawingOf(rendered.svg)).toEqual([])
    })

    it("draws in no more as the chart's animated turns on after it drew at once", async () => {
      const rendered = await renderDrawing({ animated: false })

      await nextFrame(rendered)
      rendered.animated.set(true)
      await nextFrame(rendered)

      expect(drawingOf(rendered.svg)).toEqual([])
    })

    it('counts its length in px again once it has drawn in, as a dash of your own takes it', async () => {
      const rendered = await renderDrawing()

      drawingOf(rendered.svg)[0].finish()
      await nextFrame(rendered)

      expect(curveOf(rendered.svg)?.getAttribute('pathLength')).toBeNull()
    })

    it('draws in as its first values come after none, as from a request', async () => {
      const rows = signal<object[]>([])
      const rendered = await renderChart(
        `
          <mira-line-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { rows },
      )

      await nextFrame(rendered)

      expect(drawingOf(rendered.svg)).toEqual([])

      rows.set([{ solar: 10 }, { solar: 30 }])
      await rendered.fixture.whenStable()

      expect(drawingOf(rendered.svg).length).toBe(1)
    })

    it('draws in as its first values come after rows with none', async () => {
      const rows = signal<object[]>([{ solar: null }, { solar: null }])
      const rendered = await renderChart(
        `
          <mira-line-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { rows },
      )

      await nextFrame(rendered)

      expect(drawingOf(rendered.svg)).toEqual([])

      rows.set([{ solar: 10 }, { solar: 30 }])
      await rendered.fixture.whenStable()

      expect(drawingOf(rendered.svg).length).toBe(1)
    })

    it("draws at once with the chart's animated off, and counts its length in px", async () => {
      const rendered = await renderDrawing({ animated: false })
      const curve = curveOf(rendered.svg) as SVGPathElement

      expect(drawingOf(rendered.svg)).toEqual([])

      // Its drawing in, which takes no time, has ended by the next frame.
      await nextFrame(rendered)

      expect(curve.classList).not.toContain('mira-entering')
      expect(curve.getAttribute('pathLength')).toBeNull()
    })
  })

  describe('as the chart moves it', () => {
    // solar and usage in a 400 by 200 line chart that moves them for a
    // second.
    async function renderMoving(data: object[], { animated = true } = {}) {
      const rows = signal<object[]>(data)
      const usageHidden = signal(false)
      const rendered = await renderChart(
        `
          <mira-line-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            [animated]="animated"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-line dataKey="solar" />
            <mira-line dataKey="usage" [hidden]="usageHidden()" />
          </mira-line-chart>
        `,
        { rows, usageHidden, animated },
      )

      return { ...rendered, rows, usageHidden }
    }

    // Where the chart puts each value of a series, as it places them now.
    function placesOf(
      rendered: RenderedChart,
      values: ReadonlyArray<number | null>,
    ): Array<{ x: number; y: number } | null> {
      return values.map((value, index) =>
        value === null ? null : at(rendered, index, value),
      )
    }

    // solar's line, as drawn.
    function solarOf(svg: SVGSVGElement): string | null | undefined {
      return curveOf(svg)?.getAttribute('d')
    }

    // The points with a value, where the dots go.
    function dotsAt(
      points: ReadonlyArray<{ x: number; y: number } | null>,
    ): Array<{ x: number; y: number }> {
      return points.filter((point) => point !== null)
    }

    it('moves its line and its dots from where they were drawn to their new places', async () => {
      const rendered = await renderMoving([
        { solar: 10 },
        { solar: 30 },
        { solar: 20 },
      ])
      const from = placesOf(rendered, [10, 30, 20])

      rendered.rows.set([{ solar: 30 }, { solar: 10 }, { solar: 40 }])
      await rendered.fixture.whenStable()

      const to = placesOf(rendered, [30, 10, 40])
      const half = pointsBetween(from, to, 0.5)

      expect(solarOf(rendered.svg)).toBe(linePath(from, 'linear'))
      expect(centers(rendered.svg, 'mira-line-dot')).toEqual(dotsAt(from))

      await moveTo(rendered, 500)

      expect(solarOf(rendered.svg)).toBe(linePath(half, 'linear'))
      expect(centers(rendered.svg, 'mira-line-dot')).toEqual(dotsAt(half))

      await moveTo(rendered, 'end')

      expect(solarOf(rendered.svg)).toBe(linePath(to, 'linear'))
      expect(centers(rendered.svg, 'mira-line-dot')).toEqual(dotsAt(to))
    })

    it('keeps its bigger dot on the line as it moves', async () => {
      const rendered = await renderMoving([
        { solar: 10 },
        { solar: 30 },
        { solar: 20 },
      ])
      const from = placesOf(rendered, [10, 30, 20])

      rendered.rows.set([{ solar: 30 }, { solar: 10 }, { solar: 40 }])
      await rendered.fixture.whenStable()

      const half = pointsBetween(from, placesOf(rendered, [30, 10, 40]), 0.5)

      await pointAt(rendered, rendered.chart.positions()[1]!, 100)
      await moveTo(rendered, 500)

      const [active] = centers(rendered.svg, 'mira-active-dot')

      expect(active).toEqual(half[1] as { x: number; y: number })
    })

    it('moves as the series after it is hidden, and the y axis fits it', async () => {
      const rendered = await renderMoving([
        { solar: 10, usage: 80 },
        { solar: 30, usage: 60 },
      ])
      const from = placesOf(rendered, [10, 30])

      rendered.usageHidden.set(true)
      await rendered.fixture.whenStable()

      const to = placesOf(rendered, [10, 30])

      expect(to).not.toEqual(from)

      await moveTo(rendered, 500)

      expect(solarOf(rendered.svg)).toBe(
        linePath(pointsBetween(from, to, 0.5), 'linear'),
      )
    })

    it('starts again from where it was drawn as its values change in the middle of a move', async () => {
      const rendered = await renderMoving([{ solar: 10 }, { solar: 30 }])
      const first = placesOf(rendered, [10, 30])

      rendered.rows.set([{ solar: 30 }, { solar: 10 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const drawn = pointsBetween(first, placesOf(rendered, [30, 10]), 0.5)

      rendered.rows.set([{ solar: 20 }, { solar: 40 }])
      await rendered.fixture.whenStable()

      const last = placesOf(rendered, [20, 40])

      expect(solarOf(rendered.svg)).toBe(linePath(drawn, 'linear'))

      await moveTo(rendered, 500)

      expect(solarOf(rendered.svg)).toBe(
        linePath(pointsBetween(drawn, last, 0.5), 'linear'),
      )
    })

    it("stays where it is as only another series' values change", async () => {
      // usage's 40 keeps the y axis as it is throughout.
      const rendered = await renderMoving([
        { solar: 10, usage: 40 },
        { solar: 30, usage: 20 },
        { solar: 20, usage: 30 },
      ])

      rendered.rows.set([
        { solar: 30, usage: 40 },
        { solar: 10, usage: 20 },
        { solar: 20, usage: 30 },
      ])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 'end')

      const still = solarOf(rendered.svg)

      rendered.rows.set([
        { solar: 30, usage: 40 },
        { solar: 10, usage: 30 },
        { solar: 20, usage: 20 },
      ])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      expect(solarOf(rendered.svg)).toBe(still)
    })

    it('breaks at once where a value goes missing, and moves the rest', async () => {
      const rendered = await renderMoving([
        { solar: 10 },
        { solar: 30 },
        { solar: 20 },
      ])
      const from = placesOf(rendered, [10, 30, 20])

      rendered.rows.set([{ solar: 30 }, { solar: null }, { solar: 40 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const to = placesOf(rendered, [30, null, 40])

      expect(solarOf(rendered.svg)).toBe(
        linePath(pointsBetween(from, to, 0.5), 'linear'),
      )
      expect(centers(rendered.svg, 'mira-line-dot').length).toBe(2)
    })

    it('puts the point of a datum that comes at its place at once', async () => {
      const rendered = await renderMoving([{ solar: 10 }, { solar: 30 }])
      const from = placesOf(rendered, [10, 30])

      rendered.rows.set([{ solar: 10 }, { solar: 30 }, { solar: 20 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const to = placesOf(rendered, [10, 30, 20])
      const [first, second, third] = centers(rendered.svg, 'mira-line-dot')

      expect([first, second]).toEqual(
        dotsAt(pointsBetween(from, to, 0.5).slice(0, 2)),
      )
      expect(third).toEqual(to[2] as { x: number; y: number })
    })

    it("stays where it goes as the chart's animated turns off and on again in the middle of a move", async () => {
      const rows = signal<object[]>([{ solar: 10 }, { solar: 30 }])
      const animated = signal(true)
      const rendered = await renderChart(
        `
          <mira-line-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            [animated]="animated()"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { rows, animated },
      )

      rows.set([{ solar: 30 }, { solar: 10 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const target = linePath(placesOf(rendered, [30, 10]), 'linear')

      animated.set(false)
      await rendered.fixture.whenStable()

      expect(solarOf(rendered.svg)).toBe(target)

      animated.set(true)
      await nextFrame(rendered)

      expect(solarOf(rendered.svg)).toBe(target)
    })

    it('draws its new values in the pass that takes them, before the page is painted, where a move takes no time', async () => {
      const rows = signal<object[]>([{ solar: 10 }, { solar: 30 }])
      const rendered = await renderChart(
        `
          <mira-line-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 0s"
          >
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { rows },
      )

      rows.set([{ solar: 30 }, { solar: 10 }])
      TestBed.tick()

      expect(solarOf(rendered.svg)).toBe(
        linePath(placesOf(rendered, [30, 10]), 'linear'),
      )
    })

    it("draws its new values at once with the chart's animated off", async () => {
      const rendered = await renderMoving([{ solar: 10 }, { solar: 30 }], {
        animated: false,
      })

      rendered.rows.set([{ solar: 30 }, { solar: 10 }])
      await rendered.fixture.whenStable()

      expect(solarOf(rendered.svg)).toBe(
        linePath(placesOf(rendered, [30, 10]), 'linear'),
      )
    })
  })

  describe('as a series', () => {
    it('shows in its stroke, as a stretch of line, by its name', async () => {
      const { chart } = await render(
        '<mira-line dataKey="solar" name="Solar" stroke="#d97706" />',
      )
      const [line] = chart.series()

      expect(line.color()).toBe('#d97706')
      expect(line.legendIcon).toBe('line')
      expect(line.displayName()).toBe('Solar')
      expect(line.hidden()).toBeFalse()
    })

    it('goes by its dataKey without a name', async () => {
      const { chart } = await render()

      expect(chart.series()[0].displayName()).toBe('solar')
    })
  })

  it('throws in a horizontal bar chart, hidden too', async () => {
    spyOn(console, 'error')

    await expectAsync(
      renderChart(`
        <mira-bar-chart horizontal [data]="[{ solar: 2 }]">
          <mira-bar dataKey="solar" />
          <mira-line dataKey="solar" [hidden]="true" />
        </mira-bar-chart>
      `),
    ).toBeRejectedWithError(
      'A horizontal <mira-bar-chart> takes series that lie across, such as <mira-bar>: a line or an area lays its data out along x.',
    )
  })

  it('throws in a horizontal bar chart, which lays its data out down y', async () => {
    const report = spyOn(console, 'error')

    await expectAsync(
      renderChart(`
        <mira-bar-chart horizontal [data]="[{ solar: 2 }]">
          <mira-line dataKey="solar" />
        </mira-bar-chart>
      `),
    ).toBeRejectedWithError(
      'A horizontal <mira-bar-chart> takes series that lie across, such as <mira-bar>: a line or an area lays its data out along x.',
    )
    expect(report).toHaveBeenCalled()
  })
})
