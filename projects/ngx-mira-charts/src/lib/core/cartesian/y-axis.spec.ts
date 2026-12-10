import { LOCALE_ID } from '@angular/core'
import { TestBed } from '@angular/core/testing'

import {
  type RenderedChart,
  numbersOf,
  renderChart,
  styleOf,
  translation,
} from '../../../spec-helpers/chart'

// The line of the axis drawn `index`th, the first by default, and each of
// its ticks with its label.
function axisOf(
  svg: SVGSVGElement,
  index = 0,
): {
  line: Element | null
  ticks: Array<{ x: number; y: number; label: string | undefined }>
} {
  const axis = svg.querySelectorAll('g.mira-y-axis').item(index)

  return {
    line: axis?.querySelector(':scope > line') ?? null,
    ticks: Array.from(axis?.querySelectorAll(':scope > g') ?? [], (tick) => ({
      ...translation(tick),
      label: tick.querySelector('text')?.textContent?.trim(),
    })),
  }
}

describe('MiraYAxis', () => {
  const day = [{ solar: 3 }, { solar: 87 }, { solar: 40 }]

  // Renders `axis` in a 400 by 200 line chart of `data`, in a div with
  // `style`, for what the chart inherits, such as its colors.
  function render(
    axis = '<mira-y-axis />',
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

  function labels(data: object[]): Promise<Array<string | undefined>> {
    return render(undefined, data).then(({ svg }) =>
      axisOf(svg).ticks.map(({ label }) => label),
    )
  }

  it('draws its line down the left of the plot', async () => {
    const { chart, svg } = await render()
    const { left, top, height } = chart.plot()

    expect(numbersOf(axisOf(svg).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
      left,
      left,
      top,
      top + height,
    ])
  })

  it('marks each tick of the y scale with a tick and its value', async () => {
    const { chart, svg } = await render()

    expect(axisOf(svg).ticks).toEqual(
      chart.yScale().ticks.map(({ value, offset }) => ({
        x: chart.plot().left,
        y: offset,
        label: String(value),
      })),
    )
  })

  // Text in a page that runs right to left anchors its start on the right:
  // the labels would cross the line, into the plot.
  it('keeps its labels outside its line in a page that runs right to left', async () => {
    const { svg } = await render(
      '<mira-y-axis /><mira-y-axis position="right" />',
      day,
      'direction: rtl',
    )
    const [left, right] = Array.from(
      svg.querySelectorAll('g.mira-y-axis'),
      (axis) =>
        axis.querySelector<SVGTextElement>(':scope > g text')!.getBBox(),
    )

    // In the tick's own place, where the axis' line runs at 0.
    expect(left.x + left.width).toBeLessThanOrEqual(-6)
    expect(right.x).toBeGreaterThanOrEqual(6)
  })

  it('marks zero alone with values that are all zero', async () => {
    expect(await labels([{ solar: 0 }, { solar: 0 }])).toEqual(['0'])
  })

  it('shows only its line without data', async () => {
    const { chart, svg } = await render(undefined, [])
    const { left, top, height } = chart.plot()

    expect(numbersOf(axisOf(svg).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
      left,
      left,
      top,
      top + height,
    ])
    expect(axisOf(svg).ticks).toEqual([])
  })

  it('draws each tick 6px left, with its value right-aligned left of it', async () => {
    const { svg } = await render()
    const tick = svg.querySelector('g.mira-y-axis > g')

    expect(tick?.querySelector('line')?.getAttribute('x2')).toBe('-6')
    expect(tick?.querySelector('text')?.getAttribute('text-anchor')).toBe('end')
    expect(Number(tick?.querySelector('text')?.getAttribute('x'))).toBe(-9)
    // Down by about half the height of a capital: centered on the tick.
    expect(tick?.querySelector('text')?.getAttribute('dy')).toBe('0.32em')
  })

  describe('on the right', () => {
    // A home's usage of energy in kWh on the left, and the price of a kWh in
    // € on the right, unless `priceAxis` puts it on the left too.
    function renderBoth({
      right = '<mira-y-axis position="right" [tickFormat]="euros" />',
      priceAxis = 'right',
      priceHidden = false,
    } = {}): Promise<RenderedChart> {
      return renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-y-axis />
            ${right}
            <mira-line dataKey="usage" />
            <mira-line
              dataKey="price"
              [yAxis]="priceAxis"
              [hidden]="priceHidden"
            />
          </mira-line-chart>
        `,
        {
          data: [
            { usage: 410, price: 0.31 },
            { usage: 380, price: 0.24 },
          ],
          priceAxis,
          priceHidden,
          euros: (value: number) => `€${value.toFixed(2)}`,
        },
      )
    }

    it('draws its line down the right of the plot with position="right"', async () => {
      const { chart, svg } = await renderBoth()
      const { left, width, top, height } = chart.plot()

      expect(numbersOf(axisOf(svg, 1).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
        left + width,
        left + width,
        top,
        top + height,
      ])
    })

    it('marks each tick of the right y scale with a tick and its value, the left axis those of the left one', async () => {
      const { chart, svg } = await renderBoth()
      const { left, width } = chart.plot()

      expect(axisOf(svg, 0).ticks).toEqual(
        chart.yScale().ticks.map(({ value, offset }) => ({
          x: left,
          y: offset,
          label: String(value),
        })),
      )
      expect(axisOf(svg, 1).ticks).toEqual(
        chart.rightYScale().ticks.map(({ value, offset }) => ({
          x: left + width,
          y: offset,
          label: `€${value.toFixed(2)}`,
        })),
      )
    })

    it('draws each tick 6px right, with its value left-aligned right of it', async () => {
      const { svg } = await renderBoth()
      const tick = svg.querySelectorAll('g.mira-y-axis > g').item(0)
      const rightTick = svg
        .querySelectorAll('g.mira-y-axis')
        .item(1)
        .querySelector(':scope > g')

      // The left axis' ticks stay as they are.
      expect(tick.querySelector('line')?.getAttribute('x2')).toBe('-6')
      expect(rightTick?.querySelector('line')?.getAttribute('x2')).toBe('6')
      expect(
        rightTick?.querySelector('text')?.getAttribute('text-anchor'),
      ).toBe('start')
      expect(Number(rightTick?.querySelector('text')?.getAttribute('x'))).toBe(
        9,
      )
      expect(rightTick?.querySelector('text')?.getAttribute('dy')).toBe(
        '0.32em',
      )
    })

    // Rather than made-up values, such as 0 to 1, beside the left's.
    it('shows only its line while the series on its side are all hidden', async () => {
      const { chart, svg } = await renderBoth({ priceHidden: true })
      const { left, width, top, height } = chart.plot()

      expect(numbersOf(axisOf(svg, 1).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
        left + width,
        left + width,
        top,
        top + height,
      ])
      expect(axisOf(svg, 1).ticks).toEqual([])
      expect(axisOf(svg, 0).ticks.map(({ label }) => label)).toEqual([
        '0',
        '100',
        '200',
        '300',
        '400',
        '500',
      ])
    })

    it('marks the left y scale with no series of its own', async () => {
      const { svg } = await renderBoth({
        right: '<mira-y-axis position="right" />',
        priceAxis: 'left',
      })
      const [leftTicks, rightTicks] = [0, 1].map((index) =>
        axisOf(svg, index).ticks.map(({ y, label }) => ({ y, label })),
      )

      expect(rightTicks).toEqual(leftTicks)
      expect(rightTicks.map(({ label }) => label)).toEqual([
        '0',
        '100',
        '200',
        '300',
        '400',
        '500',
      ])
    })
  })

  it('writes its values with as many decimals as the step between them has', async () => {
    // Steps of 0.05: two decimals, where one would read 0.05 as 0.1.
    expect(await labels([{ solar: -0.17 }, { solar: 0.08 }])).toEqual([
      '-0.2',
      '-0.15',
      '-0.1',
      '-0.05',
      '0',
      '0.05',
      '0.1',
    ])
  })

  it('writes as many decimals as a step under a thousandth has', async () => {
    expect(await labels([{ solar: 0.0003 }])).toEqual([
      '0',
      '0.00005',
      '0.0001',
      '0.00015',
      '0.0002',
      '0.00025',
      '0.0003',
    ])
  })

  it('writes the decimals of an axis of two ticks', async () => {
    const { svg } = await render('<mira-y-axis tickCount="1" />', [
      { solar: 0.5 },
    ])

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual(['0', '0.5'])
  })

  it('takes about 5 ticks by default', async () => {
    expect(await labels([{ solar: 75 }])).toEqual(['0', '20', '40', '60', '80'])
  })

  it('writes values of a thousand and more grouped, without decimals', async () => {
    expect(await labels([{ solar: 3500 }])).toEqual([
      '0',
      '500',
      '1,000',
      '1,500',
      '2,000',
      '2,500',
      '3,000',
      '3,500',
    ])
  })

  it('writes its values as tickFormat writes them', async () => {
    const { svg } = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-y-axis [tickFormat]="plain" />
          <mira-line dataKey="solar" />
        </mira-line-chart>
      `,
      {
        data: [{ solar: 2000 }],
        plain: (value: number) => `${value} kWh`,
      },
    )

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      '0 kWh',
      '500 kWh',
      '1000 kWh',
      '1500 kWh',
      '2000 kWh',
    ])
  })

  it("writes its values as numbers read in the app's locale", async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_ID, useValue: 'de' }],
    })

    expect(await labels([{ solar: 3500 }])).toEqual([
      '0',
      '500',
      '1.000',
      '1.500',
      '2.000',
      '2.500',
      '3.000',
      '3.500',
    ])
  })

  it("writes decimals with the app's locale's decimal mark", async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_ID, useValue: 'de' }],
    })

    expect(await labels([{ solar: 0.17 }])).toEqual([
      '0',
      '0,05',
      '0,1',
      '0,15',
      '0,2',
    ])
  })

  it('takes its width and its tick count as attributes too', async () => {
    const { chart, svg } = await render(
      '<mira-y-axis width="40" tickCount="2" />',
    )

    expect(chart.plot().left).toBe(50)
    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      '0',
      '50',
      '100',
    ])
  })

  it('draws in --mira-axis-color, and writes 12px values', async () => {
    const { svg } = await render(
      undefined,
      day,
      '--mira-axis-color: rgb(1, 2, 3)',
    )
    const label = styleOf(svg, 'g.mira-y-axis text')

    expect([
      styleOf(svg, 'g.mira-y-axis > line').stroke,
      styleOf(svg, 'g.mira-y-axis > g > line').stroke,
      label.fill,
    ]).toEqual(['rgb(1, 2, 3)', 'rgb(1, 2, 3)', 'rgb(1, 2, 3)'])
    expect(label.fontSize).toBe('12px')
  })

  for (const [scheme, color] of [
    ['light', 'rgb(102, 102, 102)'],
    ['dark', 'rgb(153, 153, 153)'],
  ]) {
    it(`draws in ${color} without --mira-axis-color, on a ${scheme} page`, async () => {
      const { svg } = await render(undefined, day, `color-scheme: ${scheme}`)

      expect(styleOf(svg, 'g.mira-y-axis > line').stroke).toBe(color)
      expect(styleOf(svg, 'g.mira-y-axis text').fill).toBe(color)
    })
  }
})
