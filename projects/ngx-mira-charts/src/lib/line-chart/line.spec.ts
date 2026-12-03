import { signal } from '@angular/core'

import {
  type RenderedChart,
  leave,
  pointAt,
  paintsOver,
  renderChart,
} from '../../spec-helpers/chart'
import { linePath } from '../core/utils/path'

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
    return { x: chart.xPositions()[index], y: chart.yScale()(value) }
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
})
