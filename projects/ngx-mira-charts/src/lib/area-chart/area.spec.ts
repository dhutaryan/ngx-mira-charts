import { signal } from '@angular/core'

import {
  type RenderedChart,
  leave,
  pointAt,
  renderChart,
} from '../../spec-helpers/chart'
import { type Point, areaPath, linePath } from '../core/utils/path'

function fillOf(svg: SVGSVGElement): SVGPathElement | null {
  return svg.querySelector('path.mira-area-fill')
}

function curveOf(svg: SVGSVGElement): SVGPathElement | null {
  return svg.querySelector('path.mira-area-curve')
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
    return { x: chart.xPositions()[index], y: chart.yScale()(value) }
  }

  // The y of zero, which the area is filled to.
  function zeroOf({ chart }: RenderedChart): number {
    return chart.yScale()(0)
  }

  // The points of `day`.
  function dayAt(rendered: RenderedChart): Point[] {
    return [at(rendered, 0, 3), at(rendered, 1, 87), at(rendered, 2, 40)]
  }

  it('fills from its line down to zero, a point per datum', async () => {
    const rendered = await render()

    expect(fillOf(rendered.svg)?.getAttribute('d')).toBe(
      areaPath(dayAt(rendered), zeroOf(rendered), 'linear'),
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
        [at(rendered, 0, 10), at(rendered, 1, 40)],
        zeroOf(rendered),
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
      areaPath(points, zeroOf(rendered), 'linear'),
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
        [at(rendered, 0, 2), at(rendered, 1, -3), at(rendered, 2, 1)],
        zeroOf(rendered),
        'linear',
      ),
    )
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
      areaPath(points, zeroOf(rendered), 'linear'),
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
      areaPath(dayAt(rendered), zeroOf(rendered), 'monotone'),
    )
    expect(curveOf(rendered.svg)?.getAttribute('d')).toBe(
      linePath(dayAt(rendered), 'monotone'),
    )
  })

  it('draws in #3182bd by default, the area at 0.1', async () => {
    const { svg } = await render()

    expect(curveOf(svg)?.getAttribute('stroke')).toBe('#3182bd')
    expect(fillOf(svg)?.getAttribute('fill')).toBe('#3182bd')
    expect(fillOf(svg)?.getAttribute('fill-opacity')).toBe('0.1')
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
    expect(fill.nextElementSibling).toBe(curveOf(svg))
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
      areaPath(points, zeroOf(rendered), 'linear'),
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
        [at(rendered, 0, 87), at(rendered, 1, 3)],
        zeroOf(rendered),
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
      areaPath(dayAt(rendered), zeroOf(rendered), 'linear'),
    )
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
      expect(fillOf(rendered.svg)?.getAttribute('fill')).toBe('#3182bd')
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

      expect(centers(rendered.svg, 'mira-area-active-dot')).toEqual([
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
      expect(curveOf(rendered.svg)?.nextElementSibling).toBe(dots[0])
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

      // Each datum's y changes.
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
    it('marks the value with a bigger dot, over a halo of its stroke', async () => {
      const rendered = await render(
        '<mira-area dataKey="solar" stroke="#d97706" fill="#fde68a" dot />',
      )

      await pointAt(rendered, 200, 100)

      const [dot] = circlesOf(rendered.svg, 'mira-area-dot')
      const [active] = circlesOf(rendered.svg, 'mira-area-active-dot')
      const [halo] = circlesOf(rendered.svg, 'mira-area-halo')
      const radius = (circle: SVGCircleElement): number =>
        Number(circle.getAttribute('r'))

      expect(centers(rendered.svg, 'mira-area-active-dot')).toEqual([
        at(rendered, 1, 87),
      ])
      expect(centers(rendered.svg, 'mira-area-halo')).toEqual([
        at(rendered, 1, 87),
      ])
      expect(radius(active)).toBeGreaterThan(radius(dot))
      expect(radius(halo)).toBeGreaterThan(radius(active))
      // The dot is drawn over the halo, so its ring isn't tinted.
      expect(halo.nextElementSibling).toBe(active)
      expect(active.getAttribute('fill')).toBe('#d97706')
      expect(halo.getAttribute('fill')).toBe('#d97706')
      expect(getComputedStyle(halo).fillOpacity).toBe('0.25')
    })

    it('draws the bigger dot over its line and its dots', async () => {
      const rendered = await render('<mira-area dataKey="solar" dot />')

      await pointAt(rendered, 200, 100)

      const dots = circlesOf(rendered.svg, 'mira-area-dot')
      const [halo] = circlesOf(rendered.svg, 'mira-area-halo')

      expect(halo.previousElementSibling).toBe(dots[dots.length - 1])
    })

    it('rings the bigger dot in --mira-background', async () => {
      const rendered = await render(
        '<mira-area dataKey="solar" />',
        day,
        '--mira-background: rgb(1, 2, 3)',
      )

      await pointAt(rendered, 200, 100)

      const [active] = circlesOf(rendered.svg, 'mira-area-active-dot')
      const style = getComputedStyle(active)

      expect(style.stroke).toBe('rgb(1, 2, 3)')
      expect(style.strokeWidth).toBe('2px')
    })

    for (const scheme of ['light', 'dark']) {
      it(`rings the bigger dot in the page's own background without it, ${scheme}`, async () => {
        // What the browser paints a page in that scheme with.
        const page = document.createElement('div')

        page.style.cssText = `color-scheme: ${scheme}; background-color: Canvas`
        document.body.append(page)

        try {
          const rendered = await render(
            '<mira-area dataKey="solar" />',
            day,
            `color-scheme: ${scheme}`,
          )

          await pointAt(rendered, 200, 100)

          const [active] = circlesOf(rendered.svg, 'mira-area-active-dot')

          expect(getComputedStyle(active).stroke).toBe(
            getComputedStyle(page).backgroundColor,
          )
        } finally {
          page.remove()
        }
      })
    }

    it('marks nothing where the area has no value', async () => {
      const rendered = await render('<mira-area dataKey="solar" />', [
        { solar: 3 },
        { solar: null },
        { solar: 40 },
      ])

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)
      expect(circlesOf(rendered.svg, 'mira-area-active-dot')).toEqual([])
      expect(circlesOf(rendered.svg, 'mira-area-halo')).toEqual([])
    })

    it('marks nothing with activeDot="false", but still draws the dots', async () => {
      const rendered = await render(
        '<mira-area dataKey="solar" activeDot="false" dot />',
      )

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)
      expect(circlesOf(rendered.svg, 'mira-area-active-dot')).toEqual([])
      expect(circlesOf(rendered.svg, 'mira-area-halo')).toEqual([])
      expect(circlesOf(rendered.svg, 'mira-area-dot').length).toBe(3)
    })

    it('marks nothing once the pointer leaves', async () => {
      const rendered = await render()

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)

      await leave(rendered)

      expect(circlesOf(rendered.svg, 'mira-area-active-dot')).toEqual([])
      expect(circlesOf(rendered.svg, 'mira-area-halo')).toEqual([])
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
})
