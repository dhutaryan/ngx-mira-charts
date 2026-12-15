import { signal } from '@angular/core'

import {
  type RenderedChart,
  leave,
  moveTo,
  nextFrame,
  numbersOf,
  pointAt,
  paintsOver,
  renderChart,
  shapeAt,
} from '../../spec-helpers/chart'
import {
  type AreaPoint,
  type Point,
  areaPath,
  linePath,
} from '../core/utils/path'
import { pointsBetween } from '../core/utils/tween'

function fillOf(svg: SVGSVGElement): SVGPathElement | null {
  return svg.querySelector('path.mira-area-fill')
}

function curveOf(svg: SVGSVGElement): SVGPathElement | null {
  return svg.querySelector('path.mira-area-curve')
}

// The paths of the areas' fills, in the order of the svg.
function fillsOf(svg: SVGSVGElement): Array<string | null> {
  return Array.from(svg.querySelectorAll('path.mira-area-fill'), (path) =>
    path.getAttribute('d'),
  )
}

// The circles of a class, in the order of the svg.
function circlesOf(svg: SVGSVGElement, name: string): SVGCircleElement[] {
  return Array.from(svg.querySelectorAll(`circle.${name}`))
}

// Their centers.
function centers(svg: SVGSVGElement, name: string): Point[] {
  return circlesOf(svg, name).map((circle) => ({
    x: Number(circle.getAttribute('cx')),
    y: Number(circle.getAttribute('cy')),
  }))
}

describe('MiraArea', () => {
  const day = [
    { hour: '06', solar: 3 },
    { hour: '12', solar: 87 },
    { hour: '18', solar: 40 },
  ]

  // Renders `area` in a 400 by 200 area chart of `data`, in a div with
  // `style`, for what the chart inherits, such as its colors.
  function render(
    area = '<mira-area dataKey="solar" />',
    data: object[] = day,
    style = '',
  ): Promise<RenderedChart> {
    return renderChart(
      `
        <div [style]="style">
          <mira-area-chart [data]="data" [width]="400" [height]="200">
            ${area}
          </mira-area-chart>
        </div>
      `,
      { data, style },
    )
  }

  // Where the chart puts a value: at its datum's x, and at the value's y.
  function at({ chart }: RenderedChart, index: number, value: number): Point {
    return { x: chart.positions()[index]!, y: chart.yScale()(value) }
  }

  // The y of zero, which the area is filled to.
  function zeroOf({ chart }: RenderedChart): number {
    return chart.yScale()(0)
  }

  // The points of `day`.
  function dayAt(rendered: RenderedChart): Point[] {
    return [at(rendered, 0, 3), at(rendered, 1, 87), at(rendered, 2, 40)]
  }

  // The points over one base, as an area alone rests on zero.
  function onBase(
    points: ReadonlyArray<Point | null>,
    base: number,
  ): Array<AreaPoint | null> {
    return points.map((point) => point && { ...point, base })
  }

  it('fills from its line down to zero, a point per datum', async () => {
    const rendered = await render()

    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(onBase(dayAt(rendered), zeroOf(rendered)), 'linear'),
    )
  })

  it('draws its line through its values', async () => {
    const rendered = await render()

    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(dayAt(rendered), 'linear'),
    )
  })

  it('plots the values under its own dataKey, whatever its name', async () => {
    const rendered = await render(
      '<mira-area dataKey="usage" name="Usage" />',
      [
        { solar: 3, usage: 10 },
        { solar: 87, usage: 40 },
      ],
    )

    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(
        onBase([at(rendered, 0, 10), at(rendered, 1, 40)], zeroOf(rendered)),
        'linear',
      ),
    )
  })

  it('plots zero as a value, not a gap', async () => {
    const rendered = await render('<mira-area dataKey="solar" />', [
      { solar: 2 },
      { solar: 0 },
      { solar: 3 },
    ])
    const points = [at(rendered, 0, 2), at(rendered, 1, 0), at(rendered, 2, 3)]

    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(onBase(points, zeroOf(rendered)), 'linear'),
    )
    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(points, 'linear'),
    )
  })

  it('fills up to zero from values below it, as down to it from values above', async () => {
    const rendered = await render('<mira-area dataKey="grid" />', [
      { grid: 2 },
      { grid: -3 },
      { grid: 1 },
    ])
    const { top, height } = rendered.chart.plot()

    // Zero is inside the plot here, not at its bottom.
    expect(zeroOf(rendered)).toBeLessThan(top + height)
    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(
        onBase(
          [at(rendered, 0, 2), at(rendered, 1, -3), at(rendered, 2, 1)],
          zeroOf(rendered),
        ),
        'linear',
      ),
    )
  })

  it('draws on the right y scale with yAxis="right", and fills and fades to its zero there', async () => {
    // The balance reaches below zero on the left, which puts zero a third of
    // the way up on both sides.
    const rendered = await render(
      `
        <mira-area dataKey="balance" />
        <mira-area dataKey="price" yAxis="right" gradient />
      `,
      [
        { balance: -150, price: 0.31 },
        { balance: 300, price: 0.24 },
        { balance: 120, price: 0.27 },
      ],
    )
    const { chart, svg } = rendered
    const y = chart.rightYScale()
    const prices = [0.31, 0.24, 0.27].map((price, index) => ({
      x: chart.positions()[index]!,
      y: y(price),
    }))
    const [, curve] = Array.from(svg.querySelectorAll('path.mira-area-curve'))
    const gradient = svg.querySelector('linearGradient')
    // 0.31, the value farthest from zero.
    const reach = y(0) - y(0.31)

    expect(curve.getAttribute('d')).toBe(linePath(prices, 'linear'))
    expect(fillsOf(svg)[1]).toBe(areaPath(onBase(prices, y(0)), 'linear'))
    expect(Number(gradient?.getAttribute('y1'))).toBeCloseTo(y(0) - reach, 6)
    expect(Number(gradient?.getAttribute('y2'))).toBeCloseTo(y(0) + reach, 6)
  })

  it('breaks where a datum has no number to plot: none, null, NaN or text', async () => {
    const rendered = await render('<mira-area dataKey="solar" />', [
      { solar: 3 },
      { solar: 87 },
      {},
      { solar: 40 },
      { solar: 20 },
      { solar: null },
      { solar: 10 },
      { solar: 30 },
      { solar: NaN },
      { solar: 5 },
      { solar: 7 },
      { solar: '87' },
      { solar: 9 },
      { solar: 12 },
    ])
    const points = [
      at(rendered, 0, 3),
      at(rendered, 1, 87),
      null,
      at(rendered, 3, 40),
      at(rendered, 4, 20),
      null,
      at(rendered, 6, 10),
      at(rendered, 7, 30),
      null,
      at(rendered, 9, 5),
      at(rendered, 10, 7),
      null,
      at(rendered, 12, 9),
      at(rendered, 13, 12),
    ]

    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(onBase(points, zeroOf(rendered)), 'linear'),
    )
    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(points, 'linear'),
    )
  })

  it('breaks where a datum has no place along a number axis', async () => {
    const rendered = await renderChart(
      `
        <mira-area-chart [data]="data" [width]="400" [height]="200">
          <mira-x-axis type="number" dataKey="day" />
          <mira-area dataKey="solar" />
        </mira-area-chart>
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
    const { chart } = rendered
    const at = (day: number, value: number): Point => ({
      x: chart.xScale()(day),
      y: chart.yScale()(value),
    })
    const points = [at(0, 3), at(10, 40), null, at(30, 10), at(40, 30)]

    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(onBase(points, zeroOf(rendered)), 'linear'),
    )
    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(points, 'linear'),
    )
  })

  it('runs on over the data without a value with connectGaps, the area and its line', async () => {
    const rendered = await render('<mira-area dataKey="solar" connectGaps />', [
      { solar: 3 },
      {},
      { solar: 40 },
      { solar: null },
      { solar: 20 },
    ])
    const points = [
      at(rendered, 0, 3),
      at(rendered, 2, 40),
      at(rendered, 4, 20),
    ]

    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(onBase(points, zeroOf(rendered)), 'linear'),
    )
    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(points, 'linear'),
    )
  })

  it('follows its curve, the line and the area alike', async () => {
    const rendered = await render(
      '<mira-area dataKey="solar" curve="monotone" />',
    )

    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(onBase(dayAt(rendered), zeroOf(rendered)), 'monotone'),
    )
    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(dayAt(rendered), 'monotone'),
    )
  })

  it("draws in the palette's first color by default, the area at 0.1", async () => {
    const { svg } = await render()

    expect(curveOf(svg)?.getAttribute('stroke')).toBe(
      'var(--_mira-palette-color-1)',
    )
    expect(fillOf(svg)?.getAttribute('fill')).toBe(
      'var(--_mira-palette-color-1)',
    )
    expect(getComputedStyle(fillOf(svg) as Element).fill).toBe(
      'rgb(37, 125, 224)',
    )
    expect(fillOf(svg)?.getAttribute('fill-opacity')).toBe('0.1')
  })

  it("draws its dots, its bigger dot and its gradient in the palette's color too", async () => {
    const rendered = await render('<mira-area dataKey="solar" dot gradient />')

    await pointAt(rendered, 200, 100)

    const fills = (name: string): Array<string | null> =>
      circlesOf(rendered.svg, name).map((dot) => dot.getAttribute('fill'))

    expect([
      ...fills('mira-area-dot'),
      ...fills('mira-active-dot'),
      ...Array.from(rendered.svg.querySelectorAll('stop'), (stop) =>
        stop.getAttribute('stop-color'),
      ),
    ]).toEqual(new Array(7).fill('var(--_mira-palette-color-1)'))
  })

  it('takes a color from the palette with an empty stroke', async () => {
    const { svg } = await render('<mira-area dataKey="solar" stroke="" />')

    expect(curveOf(svg)?.getAttribute('stroke')).toBe(
      'var(--_mira-palette-color-1)',
    )
  })

  it('fills in its stroke without a fill of its own, or with an empty one', async () => {
    const { svg } = await render(`
      <mira-area dataKey="solar" stroke="#d97706" />
      <mira-area dataKey="solar" stroke="#d97706" fill />
    `)

    expect(curveOf(svg)?.getAttribute('stroke')).toBe('#d97706')
    expect(
      Array.from(svg.querySelectorAll('path.mira-area-fill'), (fill) =>
        fill.getAttribute('fill'),
      ),
    ).toEqual(['#d97706', '#d97706'])
  })

  it('fills in its fill, its line staying in its stroke', async () => {
    const { svg } = await render(
      '<mira-area dataKey="solar" stroke="#d97706" fill="url(#sunset)" />',
    )

    expect(fillOf(svg)?.getAttribute('fill')).toBe('url(#sunset)')
    expect(curveOf(svg)?.getAttribute('stroke')).toBe('#d97706')
  })

  it('takes how opaque the area is, and a value that is not a finite number as unset', async () => {
    const { svg } = await render(`
      <mira-area dataKey="solar" fillOpacity="0.4" />
      <mira-area dataKey="solar" [fillOpacity]="0.6" />
      <mira-area dataKey="solar" fillOpacity="half" />
      <mira-area dataKey="solar" fillOpacity="Infinity" />
    `)

    expect(
      Array.from(svg.querySelectorAll('path.mira-area-fill'), (fill) =>
        fill.getAttribute('fill-opacity'),
      ),
    ).toEqual(['0.4', '0.6', '0.1', '0.1'])
  })

  it('takes a fillOpacity of 0, with a gradient or without', async () => {
    const { svg } = await render(`
      <mira-area dataKey="solar" fillOpacity="0" />
      <mira-area dataKey="solar" fillOpacity="0" gradient />
    `)

    expect(
      Array.from(svg.querySelectorAll('path.mira-area-fill'), (fill) =>
        fill.getAttribute('fill-opacity'),
      ),
    ).toEqual(['0', '0'])
  })

  it('draws its line 2px wide, and fills nothing with it', async () => {
    const { svg } = await render()
    const style = getComputedStyle(curveOf(svg) as Element)

    expect(style.fill).toBe('none')
    expect(style.strokeWidth).toBe('2px')
  })

  it('draws no line around the area, and the area under its line', async () => {
    const { svg } = await render()
    const fill = fillOf(svg) as Element

    expect(getComputedStyle(fill).stroke).toBe('none')
    expect(paintsOver(curveOf(svg) as Element, fill)).toBeTrue()
  })

  it('draws again as the data changes', async () => {
    // As many values, as far apart, so the x positions and the y scale stay
    // as they were.
    const data = signal<object[]>(day)
    const rendered = await renderChart(
      `
        <mira-area-chart [data]="data()" [width]="400" [height]="200">
          <mira-area dataKey="solar" />
        </mira-area-chart>
      `,
      { data },
    )

    data.set([{ solar: 87 }, { solar: 3 }, { solar: 40 }])
    await rendered.fixture.whenStable()

    const points = [
      at(rendered, 0, 87),
      at(rendered, 1, 3),
      at(rendered, 2, 40),
    ]

    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(onBase(points, zeroOf(rendered)), 'linear'),
    )
    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(points, 'linear'),
    )
  })

  it('draws again as its dataKey changes', async () => {
    // The same values the other way round, so the y scale stays as it was.
    const key = signal('solar')
    const rendered = await renderChart(
      `
        <mira-area-chart [data]="data" [width]="400" [height]="200">
          <mira-area [dataKey]="key()" />
        </mira-area-chart>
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

    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(
        onBase([at(rendered, 0, 87), at(rendered, 1, 3)], zeroOf(rendered)),
        'linear',
      ),
    )
  })

  it('draws in a line chart too, at its points', async () => {
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-area dataKey="solar" />
          <mira-line dataKey="solar" />
        </mira-line-chart>
      `,
      { data: day },
    )

    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(onBase(dayAt(rendered), zeroOf(rendered)), 'linear'),
    )
  })

  describe('past the ends its axis is given', () => {
    // solar, 3 at first, 87 at noon and 40 at last, on an axis from 20 to 60.
    const between = `
      <mira-y-axis min="20" max="60" />
      <mira-area dataKey="solar" dot />
    `

    it('is cut at the edges of the plot', async () => {
      const rendered = await render(between)
      const { chart, svg } = rendered
      const { top, height } = chart.plot()
      const noon = chart.positions()[1]!
      const bottom = top + height

      expect(fillOf(svg)?.getAttribute('d')).toBe(
        areaPath(onBase(dayAt(rendered), bottom), 'linear'),
      )
      expect(shapeAt(rendered, noon, top + 1)).toBe(fillOf(svg))
      expect(shapeAt(rendered, noon, top - 1)).toBe(svg)
    })

    it('shows its line past the edges by half its width, and its fill not at all', async () => {
      const { chart, svg } = await render(between)
      const { left, top, width, height } = chart.plot()
      const [fill, line] = Array.from(
        svg.querySelectorAll('clipPath rect'),
        (rect) => numbersOf(rect, ['x', 'y', 'width', 'height']),
      )

      expect(fill).toEqual([left, top, width, height])
      expect(line).toEqual([left - 1, top - 1, width + 2, height + 2])
      expect(
        [fillOf(svg), curveOf(svg)].map((path) =>
          path?.parentElement?.getAttribute('clip-path'),
        ),
      ).toEqual(
        Array.from(svg.querySelectorAll('clipPath'), ({ id }) => `url(#${id})`),
      )
    })

    it('has no dot on a value past an end, nor the bigger one', async () => {
      const rendered = await render(between)

      await pointAt(rendered, rendered.chart.positions()[1]!, 100)

      expect(rendered.chart.activeIndex()).toBe(1)
      expect(centers(rendered.svg, 'mira-active-dot')).toEqual([])
      expect(centers(rendered.svg, 'mira-area-dot')).toEqual([
        at(rendered, 2, 40),
      ])
    })

    it('is filled to the bottom of the plot where its axis starts above zero, and left whole', async () => {
      const rendered = await render(
        `
          <mira-y-axis [includeZero]="false" />
          <mira-area dataKey="solar" gradient />
        `,
        [{ solar: 43 }, { solar: 87 }, { solar: 60 }],
      )
      const { chart, svg } = rendered
      const { top, height } = chart.plot()
      const bottom = top + height
      const points = [43, 87, 60].map((value, index) =>
        at(rendered, index, value),
      )
      const gradient = svg.querySelector('linearGradient')

      expect(chart.yScale().domain[0]).toBe(40)
      expect(fillOf(svg)?.getAttribute('d')).toBe(
        areaPath(onBase(points, bottom), 'linear'),
      )
      expect(svg.querySelector('[clip-path]')).toBeNull()
      // To nothing there, from 87, the value farthest from it.
      expect(Number(gradient?.getAttribute('y1'))).toBeCloseTo(points[1].y, 6)
      expect(Number(gradient?.getAttribute('y2'))).toBeCloseTo(
        2 * bottom - points[1].y,
        6,
      )
    })

    it('is filled to the top of the plot where its axis ends below zero', async () => {
      const rendered = await render(
        `
          <mira-y-axis [includeZero]="false" />
          <mira-area dataKey="solar" />
        `,
        [{ solar: -43 }, { solar: -87 }],
      )

      expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
        areaPath(
          onBase(
            [at(rendered, 0, -43), at(rendered, 1, -87)],
            rendered.chart.plot().top,
          ),
          'linear',
        ),
      )
    })

    // Readings 10 apart, 3 and 4 in turn, on an axis from 25 to 55: half way
    // between the two at both sides.
    it('is cut right at the sides of the plot, with its line', async () => {
      const readings = Array.from({ length: 9 }, (_, index) => ({
        day: index * 10,
        solar: 3 + (index % 2),
      }))
      const rendered = await render(
        `
          <mira-x-axis type="number" dataKey="day" min="25" max="55" />
          <mira-area dataKey="solar" />
        `,
        readings,
      )
      const { chart, svg } = rendered
      const { left, width } = chart.plot()
      const half = chart.yScale()(3.5)
      const points = [
        { x: left, y: half },
        ...[3, 4, 5].map((index) => at(rendered, index, readings[index].solar)),
        { x: left + width, y: half },
      ]

      expect(fillOf(svg)?.getAttribute('d')).toBe(
        areaPath(onBase(points, zeroOf(rendered)), 'linear'),
      )
      expect(curveOf(svg)?.getAttribute('d')).toBe(linePath(points, 'linear'))
      // None of it is past the top or the bottom, to clip.
      expect(svg.querySelector('[clip-path]')).toBeNull()
    })

    // From 10 on day 10 to 40 on day 70, over rows of another series.
    it('runs across the plot with connectGaps where the data on it have no value', async () => {
      const rendered = await render(
        `
          <mira-x-axis type="number" dataKey="day" min="30" max="50" />
          <mira-area dataKey="solar" connectGaps />
        `,
        [
          { day: 10, solar: 10 },
          { day: 35 },
          { day: 45 },
          { day: 70, solar: 40 },
        ],
      )
      const { left, width } = rendered.chart.plot()
      const y = rendered.chart.yScale()
      const points = [
        { x: left, y: y(20) },
        { x: left + width, y: y(30) },
      ]

      expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
        areaPath(onBase(points, zeroOf(rendered)), 'linear'),
      )
      expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
        linePath(points, 'linear'),
      )
    })

    // A gradient of no length would paint it flat, in its full color.
    it('fades by all of its values where none is between the sides of the plot', async () => {
      const rendered = await render(
        `
          <mira-x-axis type="number" dataKey="hour" min="8" max="11" />
          <mira-area dataKey="solar" gradient />
        `,
        [
          { hour: 6, solar: 20 },
          { hour: 12, solar: 37 },
        ],
      )
      const y = rendered.chart.yScale()
      const gradient = rendered.svg.querySelector('linearGradient')

      expect(Number(gradient?.getAttribute('y1'))).toBeCloseTo(y(37), 6)
      expect(Number(gradient?.getAttribute('y2'))).toBeCloseTo(
        2 * y(0) - y(37),
        6,
      )
    })

    // 100 at noon, past the end of the y axis, or the side of the plot: it
    // doesn't make what shows any fainter. 37 is just under the top there.
    for (const [ends, farthest] of [
      ['<mira-y-axis min="0" max="60" />', 60],
      ['<mira-x-axis type="number" dataKey="hour" min="13" />', 37],
    ] as const) {
      it(`fades from the farthest it shows with ${ends}`, async () => {
        const rendered = await render(
          `${ends}<mira-area dataKey="solar" gradient />`,
          [
            { hour: 12, solar: 100 },
            { hour: 13, solar: 20 },
            { hour: 14, solar: 37 },
          ],
        )
        const y = rendered.chart.yScale()
        const gradient = rendered.svg.querySelector('linearGradient')

        expect(Number(gradient?.getAttribute('y1'))).toBeCloseTo(y(farthest), 6)
        expect(Number(gradient?.getAttribute('y2'))).toBeCloseTo(
          2 * y(0) - y(farthest),
          6,
        )
      })
    }

    it('fades from the farthest it shows, not from a value past the bottom of the plot', async () => {
      const rendered = await render(
        `
          <mira-y-axis min="20" max="60" />
          <mira-area dataKey="solar" gradient />
        `,
        [{ solar: 5 }, { solar: 25 }, { solar: 22 }],
      )
      const gradient = rendered.svg.querySelector('linearGradient')

      expect(Number(gradient?.getAttribute('y1'))).toBeCloseTo(
        rendered.chart.yScale()(25),
        6,
      )
    })

    // The edge of the area before it is off the plot at first, under 20, and
    // on it at last: kept to the plot, it would part from that area's line.
    it('rests on the area before it in its stack past the plot too', async () => {
      const rendered = await render(
        `
          <mira-y-axis min="20" max="60" />
          <mira-area dataKey="solar" stackId="power" />
          <mira-area dataKey="grid" stackId="power" />
        `,
        [
          { solar: 5, grid: 25 },
          { solar: 40, grid: 10 },
        ],
      )
      const { svg } = rendered
      const solar = [at(rendered, 0, 5), at(rendered, 1, 40)]
      const grid = [at(rendered, 0, 30), at(rendered, 1, 50)]

      expect(fillsOf(svg)).toEqual([
        areaPath(onBase(solar, zeroOf(rendered)), 'linear'),
        areaPath(
          grid.map((point, index) => ({ ...point, base: solar[index].y })),
          'linear',
        ),
      ])
      // Both are cut, the second by what it rests on alone.
      expect(svg.querySelectorAll('clipPath').length).toBe(4)
    })
  })

  describe('gradient', () => {
    function gradientOf(svg: SVGSVGElement): SVGLinearGradientElement {
      const gradient = svg.querySelector('linearGradient')

      if (!gradient) throw new Error('no gradient')

      return gradient
    }

    // Each stop's offset, color and opacity.
    function stopsOf(svg: SVGSVGElement): string[][] {
      return Array.from(gradientOf(svg).querySelectorAll('stop'), (stop) => [
        stop.getAttribute('offset') ?? '',
        stop.getAttribute('stop-color') ?? '',
        getComputedStyle(stop).stopOpacity,
      ])
    }

    it('fades from its value farthest from zero to nothing at zero', async () => {
      const rendered = await render(
        '<mira-area dataKey="solar" stroke="#d97706" gradient />',
      )
      const gradient = gradientOf(rendered.svg)
      const zero = zeroOf(rendered)
      // 87, the value farthest from zero.
      const far = at(rendered, 1, 87).y

      expect(fillOf(rendered.svg)?.getAttribute('fill')).toBe(
        `url(#${gradient.id})`,
      )
      expect(gradient.getAttribute('gradientUnits')).toBe('userSpaceOnUse')
      expect([
        gradient.getAttribute('x1'),
        gradient.getAttribute('x2'),
      ]).toEqual(['0', '0'])
      expect(Number(gradient.getAttribute('y1'))).toBeCloseTo(far, 6)
      expect(Number(gradient.getAttribute('y2'))).toBeCloseTo(2 * zero - far, 6)
      expect(stopsOf(rendered.svg)).toEqual([
        ['0', '#d97706', '1'],
        ['0.5', '#d97706', '0'],
        ['1', '#d97706', '1'],
      ])
    })

    it('fades over the gaps too, from the value farthest from zero', async () => {
      const rendered = await render('<mira-area dataKey="solar" gradient />', [
        { solar: 3 },
        { solar: 87 },
        { solar: null },
        { solar: 40 },
        { solar: 20 },
      ])
      const gradient = gradientOf(rendered.svg)

      expect(Number(gradient.getAttribute('y1'))).toBeCloseTo(
        at(rendered, 1, 87).y,
        6,
      )
    })

    it('fades as fast below zero as above it', async () => {
      const rendered = await render('<mira-area dataKey="grid" gradient />', [
        { grid: 2 },
        { grid: -3 },
        { grid: 1 },
      ])
      const gradient = gradientOf(rendered.svg)
      const zero = zeroOf(rendered)
      // -3, the value farthest from zero, below it.
      const far = at(rendered, 1, -3).y

      expect(Number(gradient.getAttribute('y2'))).toBeCloseTo(far, 6)
      expect(Number(gradient.getAttribute('y1'))).toBeCloseTo(2 * zero - far, 6)
    })

    it('is 0.4 opaque where it is strongest, or as fillOpacity says', async () => {
      const { svg } = await render(`
        <mira-area dataKey="solar" gradient />
        <mira-area dataKey="solar" gradient fillOpacity="0.7" />
      `)

      expect(
        Array.from(svg.querySelectorAll('path.mira-area-fill'), (fill) =>
          fill.getAttribute('fill-opacity'),
        ),
      ).toEqual(['0.4', '0.7'])
    })

    it('fades its fill, not its stroke', async () => {
      const { svg } = await render(
        '<mira-area dataKey="solar" stroke="#d97706" fill="#fde68a" gradient />',
      )

      expect(stopsOf(svg).map(([, color]) => color)).toEqual([
        '#fde68a',
        '#fde68a',
        '#fde68a',
      ])
    })

    it('gives each area a gradient of its own, in every chart', async () => {
      const rendered = await renderChart(
        `
          <mira-area-chart [data]="data" [width]="400" [height]="200">
            <mira-area dataKey="solar" gradient />
            <mira-area dataKey="usage" gradient />
          </mira-area-chart>
          <mira-area-chart [data]="data" [width]="400" [height]="200">
            <mira-area dataKey="solar" gradient />
          </mira-area-chart>
        `,
        {
          data: [
            { solar: 3, usage: 10 },
            { solar: 87, usage: 40 },
          ],
        },
      )
      const root = rendered.fixture.nativeElement as HTMLElement
      const areas = Array.from(root.querySelectorAll('g.mira-area'))
      const ids = areas.map((area) => area.querySelector('linearGradient')?.id)

      expect(new Set(ids).size).toBe(3)

      areas.forEach((area, index) => {
        const id = ids[index] ?? ''

        expect(
          area.querySelector('path.mira-area-fill')?.getAttribute('fill'),
        ).toBe(`url(#${id})`)
        expect(document.getElementById(id)?.closest('g.mira-area')).toBe(area)
      })
    })

    it('goes once it is turned off', async () => {
      const on = signal(true)
      const rendered = await renderChart(
        `
          <mira-area-chart [data]="data" [width]="400" [height]="200">
            <mira-area dataKey="solar" [gradient]="on()" />
          </mira-area-chart>
        `,
        { data: day, on },
      )

      on.set(false)
      await rendered.fixture.whenStable()

      expect(rendered.svg.querySelector('linearGradient')).toBeNull()
      expect(fillOf(rendered.svg)?.getAttribute('fill')).toBe(
        'var(--_mira-palette-color-1)',
      )
      expect(fillOf(rendered.svg)?.getAttribute('fill-opacity')).toBe('0.1')
    })

    it('follows the data', async () => {
      const data = signal<object[]>(day)
      const rendered = await renderChart(
        `
          <mira-area-chart [data]="data()" [width]="400" [height]="200">
            <mira-area dataKey="solar" gradient />
          </mira-area-chart>
        `,
        { data },
      )

      data.set([{ solar: 20 }, { solar: -50 }, { solar: 10 }])
      await rendered.fixture.whenStable()

      expect(Number(gradientOf(rendered.svg).getAttribute('y2'))).toBeCloseTo(
        at(rendered, 1, -50).y,
        6,
      )
    })
  })

  describe('dots', () => {
    it('draws no dots by default, but the bigger dot under the pointer', async () => {
      const rendered = await render()

      expect(circlesOf(rendered.svg, 'mira-area-dot')).toEqual([])

      await pointAt(rendered, 200, 100)

      expect(centers(rendered.svg, 'mira-active-dot')).toEqual([
        at(rendered, 1, 87),
      ])
    })

    it('marks each value with a dot in its stroke, with dot, over its line, and none at a gap', async () => {
      const rendered = await render(
        '<mira-area dataKey="solar" stroke="#d97706" fill="#fde68a" dot />',
        [{ solar: 3 }, { solar: null }, { solar: 40 }],
      )
      const dots = circlesOf(rendered.svg, 'mira-area-dot')

      expect(centers(rendered.svg, 'mira-area-dot')).toEqual([
        at(rendered, 0, 3),
        at(rendered, 2, 40),
      ])
      expect(dots.map((dot) => dot.getAttribute('fill'))).toEqual([
        '#d97706',
        '#d97706',
      ])

      const curve = curveOf(rendered.svg) as Element

      expect(dots.every((dot) => paintsOver(dot, curve))).toBeTrue()
      expect(dots.some((dot) => paintsOver(curve, dot))).toBeFalse()
    })

    it('keeps each dot with its datum, as values change places, come along or go missing', async () => {
      const data = signal<object[]>(day)
      const rendered = await renderChart(
        `
          <mira-area-chart [data]="data()" [width]="400" [height]="200">
            <mira-area dataKey="solar" dot />
          </mira-area-chart>
        `,
        { data },
      )
      const dots = (): SVGCircleElement[] =>
        circlesOf(rendered.svg, 'mira-area-dot')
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

    it('draws no dots with dot="false"', async () => {
      const rendered = await render('<mira-area dataKey="solar" dot="false" />')

      expect(circlesOf(rendered.svg, 'mira-area-dot')).toEqual([])
    })
  })

  describe('under the pointer', () => {
    it('marks the value with a dot bigger than its own, in its stroke, whatever its fill', async () => {
      const rendered = await render(
        '<mira-area dataKey="solar" stroke="#d97706" fill="#fde68a" dot />',
      )

      await pointAt(rendered, 200, 100)

      const [dot] = circlesOf(rendered.svg, 'mira-area-dot')
      const [active] = circlesOf(rendered.svg, 'mira-active-dot')
      const radius = (circle: SVGCircleElement): number =>
        Number(circle.getAttribute('r'))

      expect(centers(rendered.svg, 'mira-active-dot')).toEqual([
        at(rendered, 1, 87),
      ])
      expect(radius(active)).toBeGreaterThan(radius(dot))
      expect(active.getAttribute('fill')).toBe('#d97706')
    })

    it('draws the bigger dot over its area, its line and its dots', async () => {
      const rendered = await render('<mira-area dataKey="solar" dot />')

      await pointAt(rendered, 200, 100)

      const [active] = circlesOf(rendered.svg, 'mira-active-dot')
      const shapes = [
        fillOf(rendered.svg) as Element,
        curveOf(rendered.svg) as Element,
        ...circlesOf(rendered.svg, 'mira-area-dot'),
      ]

      expect(shapes.length).toBe(5)
      expect(shapes.every((shape) => paintsOver(active, shape))).toBeTrue()
      expect(shapes.some((shape) => paintsOver(shape, active))).toBeFalse()
    })

    it('marks nothing where the area has no value', async () => {
      const rendered = await render('<mira-area dataKey="solar" />', [
        { solar: 3 },
        { solar: null },
        { solar: 40 },
      ])

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)
      expect(circlesOf(rendered.svg, 'mira-active-dot')).toEqual([])
      expect(circlesOf(rendered.svg, 'mira-active-dot-halo')).toEqual([])
    })

    it('marks nothing with activeDot="false", but still draws the dots', async () => {
      const rendered = await render(
        '<mira-area dataKey="solar" activeDot="false" dot />',
      )

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)
      expect(circlesOf(rendered.svg, 'mira-active-dot')).toEqual([])
      expect(circlesOf(rendered.svg, 'mira-active-dot-halo')).toEqual([])
      expect(circlesOf(rendered.svg, 'mira-area-dot').length).toBe(3)
    })

    it('marks nothing once the pointer leaves', async () => {
      const rendered = await render()

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)

      await leave(rendered)

      expect(circlesOf(rendered.svg, 'mira-active-dot')).toEqual([])
      expect(circlesOf(rendered.svg, 'mira-active-dot-halo')).toEqual([])
    })
  })

  describe('in a stack', () => {
    // The fills and the lines of the areas, in the order of the svg.
    function fills(svg: SVGSVGElement): Array<string | null> {
      return Array.from(svg.querySelectorAll('path.mira-area-fill'), (path) =>
        path.getAttribute('d'),
      )
    }

    function lines(svg: SVGSVGElement): Array<string | null> {
      return Array.from(svg.querySelectorAll('path.mira-area-curve'), (path) =>
        path.getAttribute('d'),
      )
    }

    // Each point over the y of `bases`' point at its datum.
    function over(points: Point[], bases: Point[]): AreaPoint[] {
      return points.map((point, index) => ({ ...point, base: bases[index].y }))
    }

    const areas = `
      <mira-area dataKey="solar" stackId="power" stroke="#d97706" dot />
      <mira-area dataKey="grid" stackId="power" stroke="#3b82f6" dot />
    `

    it('fills down to the line of the area before it, and draws its line through its ends', async () => {
      const rendered = await render(areas, [
        { solar: 3, grid: 10 },
        { solar: 87, grid: 40 },
        { solar: 40, grid: 20 },
      ])
      const solar = dayAt(rendered)
      const grid = [
        at(rendered, 0, 13),
        at(rendered, 1, 127),
        at(rendered, 2, 60),
      ]

      expect(fills(rendered.svg)).toEqual([
        areaPath(onBase(solar, zeroOf(rendered)), 'linear'),
        areaPath(over(grid, solar), 'linear'),
      ])
      expect(lines(rendered.svg)[1]).toBe(linePath(grid, 'linear'))
    })

    it('fills down to the curve of the area before it, on its own curve', async () => {
      const rendered = await render(
        `
          <mira-area dataKey="solar" stackId="power" curve="monotone" />
          <mira-area dataKey="grid" stackId="power" curve="monotone" />
        `,
        [
          { solar: 3, grid: 10 },
          { solar: 87, grid: 40 },
          { solar: 40, grid: 20 },
        ],
      )
      const grid = [
        at(rendered, 0, 13),
        at(rendered, 1, 127),
        at(rendered, 2, 60),
      ]

      expect(fills(rendered.svg)[1]).toBe(
        areaPath(over(grid, dayAt(rendered)), 'monotone'),
      )
    })

    it('thins to nothing where it has no value, with no dot there, and the area after it rests on the one before', async () => {
      const rendered = await render(
        `
          ${areas}
          <mira-area dataKey="battery" stackId="power" />
        `,
        [
          { solar: 3, grid: 10, battery: 5 },
          { solar: 87, battery: 5 },
          { solar: 40, grid: 20, battery: 5 },
        ],
      )
      const solar = dayAt(rendered)
      const grid = [at(rendered, 0, 13), solar[1], at(rendered, 2, 60)]
      const battery = [
        at(rendered, 0, 18),
        at(rendered, 1, 92),
        at(rendered, 2, 65),
      ]

      expect(fills(rendered.svg).slice(1)).toEqual([
        areaPath(over(grid, solar), 'linear'),
        areaPath(over(battery, grid), 'linear'),
      ])
      // Its line runs on, along the line of the area before it.
      expect(lines(rendered.svg)[1]).toBe(linePath(grid, 'linear'))
      expect(
        circlesOf(rendered.svg, 'mira-area-dot')
          .filter((dot) => dot.getAttribute('fill') === '#3b82f6')
          .map((dot) => Number(dot.getAttribute('cx'))),
      ).toEqual([grid[0].x, grid[2].x])
    })

    it('breaks with connectGaps too, where a datum has no place along a number axis', async () => {
      const rendered = await renderChart(
        `
          <mira-area-chart [data]="data" [width]="400" [height]="200">
            <mira-x-axis type="number" dataKey="day" />
            <mira-area dataKey="solar" stackId="power" />
            <mira-area dataKey="grid" stackId="power" connectGaps />
          </mira-area-chart>
        `,
        {
          data: [
            { day: 0, solar: 3, grid: 10 },
            { solar: 87, grid: 5 },
            { day: 40, solar: 40, grid: 20 },
          ],
        },
      )
      const { chart } = rendered
      const at = (day: number, value: number): Point => ({
        x: chart.xScale()(day),
        y: chart.yScale()(value),
      })

      expect(lines(rendered.svg)[1]).toBe(
        linePath([at(0, 13), null, at(40, 60)], 'linear'),
      )
    })

    it('marks nothing under the pointer where it has no value', async () => {
      const rendered = await render(areas, [
        { solar: 3, grid: 10 },
        { solar: 87 },
        { solar: 40, grid: 20 },
      ])

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)
      expect(centers(rendered.svg, 'mira-active-dot')).toEqual([
        at(rendered, 1, 87),
      ])
    })

    it('draws its bigger dot and its halo over the area after it', async () => {
      const rendered = await render(areas, [
        { solar: 20, grid: 60 },
        { solar: 40, grid: 40 },
        { solar: 20, grid: 60 },
      ])

      await pointAt(rendered, 200, 150)

      const solar = ['mira-active-dot-halo', 'mira-active-dot'].map((name) =>
        rendered.svg.querySelector(`.${name}[fill="#d97706"]`),
      )
      // The grid's area, filled over solar's line, its line and its dots.
      const grid = [
        rendered.svg.querySelector('.mira-area-fill[fill="#3b82f6"]'),
        rendered.svg.querySelector('.mira-area-curve[stroke="#3b82f6"]'),
        ...rendered.svg.querySelectorAll('.mira-area-dot[fill="#3b82f6"]'),
      ]

      expect(solar.every((shape) => shape !== null)).toBeTrue()
      expect(grid.every((shape) => shape !== null)).toBeTrue()
      expect(grid.length).toBe(5)
      // Each area marks its value in its own color.
      expect(
        Array.from(rendered.svg.querySelectorAll('.mira-active-dot'), (dot) =>
          dot.getAttribute('fill'),
        ),
      ).toEqual(['#d97706', '#3b82f6'])

      for (const mark of solar as Element[]) {
        for (const shape of grid as Element[]) {
          expect(paintsOver(mark, shape))
            .withContext(`${mark.getAttribute('class')} over the grid`)
            .toBeTrue()
          expect(paintsOver(shape, mark))
            .withContext(`the grid over ${mark.getAttribute('class')}`)
            .toBeFalse()
        }
      }
    })

    it('draws nothing with no value at all', async () => {
      const rendered = await render(`
        <mira-area dataKey="solar" stackId="power" />
        <mira-area dataKey="nothing" stackId="power" />
      `)

      expect(fills(rendered.svg)[1]).toBe('')
      expect(lines(rendered.svg)[1]).toBe('')
    })

    it('fades from its own values only, not from where it thins to nothing', async () => {
      // The grid has no value where solar peaks: its line runs over that
      // peak, but its gradient reaches only as far as its values.
      const rendered = await render(
        `
          <mira-area dataKey="solar" stackId="power" />
          <mira-area dataKey="grid" stackId="power" gradient />
        `,
        [{ solar: 10 }, { solar: 1, grid: 1 }],
      )
      const gradient = rendered.svg.querySelector('linearGradient')

      expect(Number(gradient?.getAttribute('y1'))).toBeCloseTo(
        at(rendered, 1, 2).y,
        6,
      )
    })

    it('fades toward zero with a gradient, from where its line is farthest from it', async () => {
      const rendered = await render(
        `
          <mira-area dataKey="solar" stackId="power" />
          <mira-area dataKey="grid" stackId="power" gradient />
        `,
        [
          { solar: 3, grid: 10 },
          { solar: 87, grid: 40 },
        ],
      )
      const gradient = rendered.svg.querySelector('linearGradient')
      const zero = zeroOf(rendered)
      // 127, the end of the stack farthest from zero.
      const far = at(rendered, 1, 127).y

      expect(Number(gradient?.getAttribute('y1'))).toBeCloseTo(far, 6)
      expect(Number(gradient?.getAttribute('y2'))).toBeCloseTo(
        2 * zero - far,
        6,
      )
    })
  })

  describe('as the chart moves it', () => {
    // solar, and usage after it, both in the stack `stack` or on zero, in a
    // 400 by 200 area chart that moves them for a second.
    async function renderMoving(data: object[], stack = '', solar = '') {
      const rows = signal<object[]>(data)
      const rendered = await renderChart(
        `
          <mira-area-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-area dataKey="solar" [stackId]="stack" ${solar} />
            <mira-area dataKey="usage" [stackId]="stack" />
          </mira-area-chart>
        `,
        { rows, stack },
      )

      return { ...rendered, rows }
    }

    // An area's points as the chart places them now: each value, over the
    // value it rests on.
    function placed(
      { chart }: RenderedChart,
      ends: readonly number[],
      starts: readonly number[],
    ): AreaPoint[] {
      const y = chart.yScale()

      return ends.map((end, index) => ({
        x: chart.positions()[index]!,
        y: y(end),
        base: y(starts[index]),
      }))
    }

    function curvesOf(svg: SVGSVGElement): Array<string | null> {
      return Array.from(svg.querySelectorAll('path.mira-area-curve'), (path) =>
        path.getAttribute('d'),
      )
    }

    it('moves its area and its line from where they were drawn to their new places', async () => {
      const rendered = await renderMoving([
        { solar: 10 },
        { solar: 30 },
        { solar: 20 },
      ])
      const from = placed(rendered, [10, 30, 20], [0, 0, 0])

      rendered.rows.set([{ solar: 30 }, { solar: 10 }, { solar: 40 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const half = pointsBetween(
        from,
        placed(rendered, [30, 10, 40], [0, 0, 0]),
        0.5,
      )

      expect(fillsOf(rendered.svg)[0]).toBe(areaPath(half, 'linear'))
      expect(curvesOf(rendered.svg)[0]).toBe(linePath(half, 'linear'))
    })

    it('moves its dots, its bigger dot and its gradient along with it', async () => {
      const rendered = await renderMoving(
        [{ solar: 10 }, { solar: 30 }, { solar: 20 }],
        '',
        'dot gradient',
      )
      const from = placed(rendered, [10, 30, 20], [0, 0, 0])

      rendered.rows.set([{ solar: 30 }, { solar: 10 }, { solar: 40 }])
      await rendered.fixture.whenStable()
      await pointAt(rendered, rendered.chart.positions()[1]!, 100)
      await moveTo(rendered, 500)

      const half = pointsBetween(
        from,
        placed(rendered, [30, 10, 40], [0, 0, 0]),
        0.5,
      ) as AreaPoint[]
      const [active] = centers(rendered.svg, 'mira-active-dot')
      const zero = rendered.chart.yScale()(0)
      const reach = Math.max(...half.map((point) => Math.abs(point.y - zero)))
      const gradient = rendered.svg.querySelector('linearGradient')

      expect(centers(rendered.svg, 'mira-area-dot')).toEqual(
        half.map(({ x, y }) => ({ x, y })),
      )
      expect(active).toEqual({ x: half[1].x, y: half[1].y })
      expect(Number(gradient?.getAttribute('y1'))).toBe(zero - reach)
      expect(Number(gradient?.getAttribute('y2'))).toBe(zero + reach)
    })

    it('fades its gradient to zero where it is drawn, as a change takes zero elsewhere', async () => {
      const rendered = await renderMoving(
        [{ solar: 10 }, { solar: 30 }],
        '',
        'gradient',
      )
      const from = placed(rendered, [10, 30], [0, 0])
      const zeroFrom = rendered.chart.yScale()(0)

      // A value below zero, which takes zero up the chart.
      rendered.rows.set([{ solar: -30 }, { solar: 30 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const half = pointsBetween(from, placed(rendered, [-30, 30], [0, 0]), 0.5)
      const [{ y: zero }] = pointsBetween(
        [{ x: 0, y: zeroFrom }],
        [{ x: 0, y: rendered.chart.yScale()(0) }],
        0.5,
      )
      const reach = Math.max(...half.map((point) => Math.abs(point.y - zero)))
      const gradient = rendered.svg.querySelector('linearGradient')

      // The area rests on zero on its way there, and the gradient's middle
      // goes along with it.
      expect(zero).not.toBe(zeroFrom)
      expect(half.map((point) => point.base)).toEqual([zero, zero])
      expect(Number(gradient?.getAttribute('y1'))).toBe(zero - reach)
      expect(Number(gradient?.getAttribute('y2'))).toBe(zero + reach)
    })

    it('rests on the area before it in its stack all the way, as both move', async () => {
      const rendered = await renderMoving(
        [
          { solar: 10, usage: 10 },
          { solar: 20, usage: 10 },
        ],
        'power',
      )
      const solarFrom = placed(rendered, [10, 20], [0, 0])
      const usageFrom = placed(rendered, [20, 30], [10, 20])

      rendered.rows.set([
        { solar: 20, usage: 20 },
        { solar: 10, usage: 10 },
      ])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const solar = pointsBetween(
        solarFrom,
        placed(rendered, [20, 10], [0, 0]),
        0.5,
      )
      const usage = pointsBetween(
        usageFrom,
        placed(rendered, [40, 20], [20, 10]),
        0.5,
      )

      expect(usage.map((point) => point?.base)).toEqual(
        solar.map((point) => point?.y),
      )
      expect(curvesOf(rendered.svg)[0]).toBe(linePath(solar, 'linear'))
      expect(fillsOf(rendered.svg)[1]).toBe(areaPath(usage, 'linear'))
    })
  })

  describe('as it comes into the chart', () => {
    // solar, with its dots, and usage stacked on it, in a 400 by 200 area
    // chart whose animations take a second. Its line of 50 keeps the y axis
    // as it is while usage comes and goes.
    async function renderEntering({ animated = true } = {}) {
      const usageHidden = signal(false)
      const isAnimated = signal(animated)
      const duration = signal('1000ms')
      const rendered = await renderChart(
        `
          <mira-area-chart
            [data]="data"
            [width]="400"
            [height]="200"
            [animated]="animated()"
            [style.--mira-animation-duration]="duration()"
          >
            <mira-area dataKey="solar" stackId="power" dot />
            <mira-area
              dataKey="usage"
              stackId="power"
              [hidden]="usageHidden()"
            />
            <mira-line dataKey="cap" />
          </mira-area-chart>
        `,
        {
          data: [
            { solar: 20, usage: 5, cap: 50 },
            { solar: 30, usage: 10, cap: 50 },
          ],
          usageHidden,
          animated: isAnimated,
          duration,
        },
      )

      return { ...rendered, usageHidden, animated: isAnimated, duration }
    }

    function shapesOf(svg: SVGSVGElement): SVGGElement[] {
      return Array.from(svg.querySelectorAll('g.mira-area-shape'))
    }

    // What an area's shape plays in CSS, its opening, while it's under way.
    function openingOf(svg: SVGSVGElement, index = 0): Animation[] {
      return shapesOf(svg)[index]?.getAnimations() ?? []
    }

    // Both areas opened, which they've given up by the next frame.
    async function opened(rendered: RenderedChart): Promise<void> {
      for (const shape of shapesOf(rendered.svg)) {
        shape.getAnimations().forEach((animation) => animation.finish())
      }

      await nextFrame(rendered)
    }

    it("opens from left to right on the chart's first render, over --mira-animation-duration", async () => {
      const rendered = await renderEntering()
      const [shape] = shapesOf(rendered.svg)
      const [opening] = openingOf(rendered.svg)

      expect(opening.effect?.getTiming().duration).toBe(1000)

      // Eased in and out: about an eighth of the way open at a quarter of the
      // duration.
      opening.pause()
      opening.currentTime = 250

      const [, closed] =
        /calc\(([\d.]+)%/.exec(getComputedStyle(shape).clipPath) ?? []

      expect(100 - Number(closed)).toBeCloseTo(12.92, 1)

      // Half way along, past the line's width above and below.
      opening.currentTime = 500

      expect(getComputedStyle(shape).clipPath).toBe(
        'inset(-10px 50% -10px -10px)',
      )
      expect(getComputedStyle(shape).opacity).toBe('1')

      await opened(rendered)

      expect(getComputedStyle(shape).clipPath).toBe('none')
      expect(openingOf(rendered.svg)).toEqual([])
    })

    it('shows its dots at once, as the area opens', async () => {
      const rendered = await renderEntering()
      const dots = circlesOf(rendered.svg, 'mira-area-dot')

      expect(openingOf(rendered.svg).length).toBe(1)
      expect(dots.length).toBe(2)
      expect(dots.flatMap((dot) => dot.getAnimations())).toEqual([])
    })

    it('keeps opening, frame after frame, until it has opened', async () => {
      const rendered = await renderEntering()

      await nextFrame(rendered)
      await nextFrame(rendered)

      expect(openingOf(rendered.svg).length).toBe(1)
    })

    it('opens no more as the duration grows after it has opened', async () => {
      const rendered = await renderEntering()

      await opened(rendered)
      rendered.duration.set('3000ms')
      await nextFrame(rendered)

      expect(openingOf(rendered.svg)).toEqual([])
    })

    it('opens as its first values come after none, as from a request', async () => {
      const rows = signal<object[]>([])
      const rendered = await renderChart(
        `
          <mira-area-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-area dataKey="solar" />
          </mira-area-chart>
        `,
        { rows },
      )

      await nextFrame(rendered)

      expect(openingOf(rendered.svg)).toEqual([])

      rows.set([{ solar: 10 }, { solar: 30 }])
      await rendered.fixture.whenStable()

      expect(openingOf(rendered.svg).length).toBe(1)
    })

    it('opens in its stack as its first values come, after it had none to show', async () => {
      const rows = signal<object[]>([
        { solar: 10, usage: null },
        { solar: 20, usage: null },
      ])
      const rendered = await renderChart(
        `
          <mira-area-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-area dataKey="solar" stackId="power" />
            <mira-area dataKey="usage" stackId="power" />
          </mira-area-chart>
        `,
        { rows },
      )

      await nextFrame(rendered)

      expect(openingOf(rendered.svg, 1)).toEqual([])

      rows.set([
        { solar: 10, usage: 5 },
        { solar: 20, usage: 5 },
      ])
      await rendered.fixture.whenStable()

      expect(openingOf(rendered.svg, 1).length).toBe(1)
    })

    it("keeps opening as an animation of the app's own on its fill ends", async () => {
      // A blink of the app's, ended long before the opening.
      const style = document.createElement('style')

      style.textContent = `
        @keyframes app-blink { from { opacity: 0.5; } }
        .mira-area-fill { animation: app-blink 10ms; }
      `
      document.head.append(style)

      try {
        const rendered = await renderEntering()

        await new Promise((resolve) => setTimeout(resolve, 100))
        await nextFrame(rendered)

        expect(openingOf(rendered.svg).length).toBe(1)
      } finally {
        style.remove()
      }
    })

    it("opens at once with the chart's animated off", async () => {
      const rendered = await renderEntering({ animated: false })

      expect(openingOf(rendered.svg)).toEqual([])

      // Its opening, which takes no time, has ended by the next frame.
      await nextFrame(rendered)

      expect(shapesOf(rendered.svg)[0].classList).not.toContain('mira-entering')
    })

    it('opens anew as it is shown again, where it goes at once', async () => {
      const rendered = await renderEntering()

      await opened(rendered)
      rendered.usageHidden.set(true)
      await rendered.fixture.whenStable()
      rendered.usageHidden.set(false)
      await rendered.fixture.whenStable()

      const y = rendered.chart.yScale()
      const xs = rendered.chart.positions()
      const to: AreaPoint[] = [
        { x: xs[0]!, y: y(25), base: y(20) },
        { x: xs[1]!, y: y(40), base: y(30) },
      ]

      expect(openingOf(rendered.svg, 1).length).toBe(1)

      await moveTo(rendered, 0)

      expect(fillsOf(rendered.svg)[1]).toBe(areaPath(to, 'linear'))
    })
  })

  describe('as a series', () => {
    it('shows in its stroke, not its fill, as a square, by its name', async () => {
      const { chart } = await render(
        '<mira-area dataKey="solar" name="Solar" stroke="#d97706" fill="#fde68a" />',
      )
      const [area] = chart.series()

      expect(area.color()).toBe('#d97706')
      expect(area.legendIcon).toBe('square')
      expect(area.displayName()).toBe('Solar')
      expect(area.hidden()).toBeFalse()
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
          <mira-area dataKey="solar" [hidden]="true" />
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
          <mira-area dataKey="solar" />
        </mira-bar-chart>
      `),
    ).toBeRejectedWithError(
      'A horizontal <mira-bar-chart> takes series that lie across, such as <mira-bar>: a line or an area lays its data out along x.',
    )
    expect(report).toHaveBeenCalled()
  })
})
