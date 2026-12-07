import { signal } from '@angular/core'

import {
  type RenderedChart,
  numbersOf,
  renderChart,
  styleOf,
  translation,
} from '../../../spec-helpers/chart'

// The axis's line, and each of its ticks with its label.
function axisOf(svg: SVGSVGElement): {
  line: Element | null
  ticks: Array<{ x: number; y: number; label: string | undefined }>
} {
  const axis = svg.querySelector('g.mira-x-axis')

  return {
    line: axis?.querySelector(':scope > line') ?? null,
    ticks: Array.from(axis?.querySelectorAll(':scope > g') ?? [], (tick) => ({
      ...translation(tick),
      label: tick.querySelector('text')?.textContent?.trim(),
    })),
  }
}

describe('MiraXAxis', () => {
  const day = [
    { hour: '06', solar: 3 },
    { hour: '12', solar: 87 },
    { hour: '18', solar: 40 },
  ]

  // Renders `axis` in a 400 by 200 line chart of `data`, in a div with
  // `style`, for what the chart inherits, such as its colors.
  function render(
    axis = '<mira-x-axis dataKey="hour" />',
    data: object[] = day,
    style = '',
  ): Promise<RenderedChart> {
    return renderChart(
      `
        <div [style]="style">
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            ${axis}
            <mira-line dataKey="solar" />
          </mira-line-chart>
        </div>
      `,
      { data, style },
    )
  }

  it('draws its line across the plot at zero: along its bottom for values above zero', async () => {
    const { chart, svg } = await render()
    const { left, top, width, height } = chart.plot()

    expect(chart.yScale()(0)).toBe(top + height)
    expect(numbersOf(axisOf(svg).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
      left,
      left + width,
      top + height,
      top + height,
    ])
  })

  it('draws its line across the plot at zero, where values below it fall from', async () => {
    const { chart, svg } = await render(undefined, [
      { hour: '06', solar: -35 },
      { hour: '12', solar: 87 },
    ])
    const zero = chart.yScale()(0)
    const { top, height } = chart.plot()

    expect(zero).toBeLessThan(top + height)
    expect(numbersOf(axisOf(svg).line, ['y1', 'y2'])).toEqual([zero, zero])
  })

  it('marks each datum with a tick and its label, under the plot', async () => {
    const { chart, svg } = await render()
    const { top, height } = chart.plot()

    expect(axisOf(svg).ticks).toEqual(
      chart.xPositions().map((x, index) => ({
        x,
        y: top + height,
        label: day[index].hour,
      })),
    )
  })

  it('keeps its ticks and labels under the plot, clear of values below zero', async () => {
    const { chart, svg } = await render(undefined, [
      { hour: '06', solar: -35 },
      { hour: '12', solar: 87 },
    ])
    const { top, height } = chart.plot()

    expect(axisOf(svg).ticks.map(({ y }) => y)).toEqual([
      top + height,
      top + height,
    ])
  })

  it('labels its ticks with indexes without a dataKey', async () => {
    const { svg } = await render('<mira-x-axis />')

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual(['0', '1', '2'])
  })

  it('keeps each tick with its datum, as the chart changes size, and as labels change or repeat', async () => {
    const warn = spyOn(console, 'warn')
    const data = signal<object[]>(day)
    const width = signal(400)
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="data()" [width]="width()" [height]="200">
          <mira-x-axis dataKey="hour" />
          <mira-line dataKey="solar" />
        </mira-line-chart>
      `,
      { data, width },
    )
    const ticks = (): Element[] =>
      Array.from(rendered.svg.querySelectorAll('g.mira-x-axis > g'))
    // The very elements, in order: toEqual would compare their markup.
    const same = (actual: Element[], expected: Element[]): boolean =>
      actual.length === expected.length &&
      actual.every((element, index) => element === expected[index])
    const [first, second, third] = ticks()

    width.set(300)
    await rendered.fixture.whenStable()

    expect(same(ticks(), [first, second, third]))
      .withContext('a chart that changes size')
      .toBeTrue()

    data.set([
      { hour: '06', solar: 3 },
      { hour: '06', solar: 87 },
      { hour: '18', solar: 40 },
      { hour: '24', solar: 10 },
    ])
    await rendered.fixture.whenStable()

    const fourth = ticks()[3]

    expect(axisOf(rendered.svg).ticks.map(({ label }) => label)).toEqual([
      '06',
      '06',
      '18',
      '24',
    ])
    expect(same(ticks(), [first, second, third, fourth]))
      .withContext('labels that change or repeat, and a datum that comes along')
      .toBeTrue()
    expect(warn).not.toHaveBeenCalled()
  })

  it('draws each tick 6px down, with its label centered under it', async () => {
    const { svg } = await render()
    const tick = svg.querySelector('g.mira-x-axis > g')

    expect(tick?.querySelector('line')?.getAttribute('y2')).toBe('6')
    expect(tick?.querySelector('text')?.getAttribute('text-anchor')).toBe(
      'middle',
    )
    expect(Number(tick?.querySelector('text')?.getAttribute('y'))).toBe(9)
    // Down by the height of a capital: the text hangs from y, under the tick.
    expect(tick?.querySelector('text')?.getAttribute('dy')).toBe('0.71em')
  })

  it('takes its height as an attribute too', async () => {
    const { chart } = await render('<mira-x-axis dataKey="hour" height="20" />')

    expect(chart.plot().height).toBe(160)
  })

  it('draws in --mira-axis-color, and writes 12px labels', async () => {
    const { svg } = await render(
      undefined,
      day,
      '--mira-axis-color: rgb(1, 2, 3)',
    )
    const line = styleOf(svg, 'g.mira-x-axis > line')
    const tick = styleOf(svg, 'g.mira-x-axis > g > line')
    const label = styleOf(svg, 'g.mira-x-axis text')

    expect([line.stroke, tick.stroke, label.fill]).toEqual([
      'rgb(1, 2, 3)',
      'rgb(1, 2, 3)',
      'rgb(1, 2, 3)',
    ])
    expect(label.fontSize).toBe('12px')
  })

  for (const [scheme, color] of [
    ['light', 'rgb(102, 102, 102)'],
    ['dark', 'rgb(153, 153, 153)'],
  ]) {
    it(`draws in ${color} without --mira-axis-color, on a ${scheme} page`, async () => {
      const { svg } = await render(undefined, day, `color-scheme: ${scheme}`)

      expect(styleOf(svg, 'g.mira-x-axis > line').stroke).toBe(color)
      expect(styleOf(svg, 'g.mira-x-axis text').fill).toBe(color)
    })
  }
})
