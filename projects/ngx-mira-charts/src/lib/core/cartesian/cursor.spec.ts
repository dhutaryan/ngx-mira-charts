import {
  type RenderedChart,
  leave,
  pointAt,
  numbersOf,
  renderChart,
  styleOf,
} from '../../../spec-helpers/chart'
import type { MiraBarChart } from '../../bar-chart/bar-chart'

describe('MiraCursor', () => {
  const day = [{ solar: 3 }, { solar: 87 }, { solar: 40 }]

  // Renders a cursor in a 400 by 200 chart of `day`, a line chart or a bar
  // chart, in a div with `style`, for what the chart inherits.
  function render(
    kind: 'line' | 'bar' = 'line',
    style = '',
  ): Promise<RenderedChart> {
    return renderChart(
      `
        <div [style]="style">
          <mira-${kind}-chart [data]="day" [width]="400" [height]="200">
            <mira-cursor />
            <mira-${kind} dataKey="solar" />
          </mira-${kind}-chart>
        </div>
      `,
      { day, style },
    )
  }

  function cursorOf(svg: SVGSVGElement): Element[] {
    return Array.from(svg.querySelectorAll('.mira-cursor, .mira-cursor-band'))
  }

  it('draws nothing while the pointer is off the plot', async () => {
    const rendered = await render()

    expect(cursorOf(rendered.svg)).toEqual([])

    await pointAt(rendered, 5, 100)

    expect(cursorOf(rendered.svg)).toEqual([])
  })

  it('draws a line down the plot at the datum under the pointer', async () => {
    const rendered = await render()

    await pointAt(rendered, 200, 100)

    const { top, height } = rendered.chart.plot()
    const x = rendered.chart.positions()[1]!

    const line = rendered.svg.querySelector('line.mira-cursor')

    expect(cursorOf(rendered.svg).length).toBe(1)
    expect(numbersOf(line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
      x,
      x,
      top,
      top + height,
    ])
    // A hairline, of the svg's own width.
    expect(line?.getAttribute('stroke-width')).toBeNull()
    expect(line?.classList.contains('mira-cursor-band')).toBeFalse()
  })

  it('covers the band of the datum under the pointer, in a chart with bands', async () => {
    const rendered = await render('bar')

    await pointAt(rendered, 200, 100)

    const { top, height } = rendered.chart.plot()
    const bandwidth = (rendered.chart as MiraBarChart).bandwidth()
    const x = rendered.chart.positions()[1]!

    // A line down the middle of the band, as thick as the band, with a class
    // of its own, apart from the line's.
    expect(cursorOf(rendered.svg).length).toBe(1)
    expect(rendered.svg.querySelector('.mira-cursor')).toBeNull()
    expect(
      numbersOf(rendered.svg.querySelector('line.mira-cursor-band'), [
        'x1',
        'x2',
        'y1',
        'y2',
        'stroke-width',
      ]),
    ).toEqual([x, x, top, top + height, bandwidth])
  })

  it('covers the band across the plot in a horizontal bar chart', async () => {
    // A plot from 10 to 380 across and from 10 to 190 down: a band 60px
    // tall for each datum, the second from 70 to 130.
    const rendered = await renderChart(
      `
        <mira-bar-chart horizontal [data]="day" [width]="400" [height]="200">
          <mira-cursor />
          <mira-bar dataKey="solar" />
        </mira-bar-chart>
      `,
      { day },
    )

    await pointAt(rendered, 200, 128)

    expect(cursorOf(rendered.svg).length).toBe(1)
    expect(
      numbersOf(rendered.svg.querySelector('line.mira-cursor-band'), [
        'x1',
        'x2',
        'y1',
        'y2',
        'stroke-width',
      ]),
    ).toEqual([10, 380, 100, 100, 60])
  })

  it('follows the pointer to another datum, and goes once it leaves', async () => {
    const rendered = await render()

    await pointAt(rendered, 200, 100)
    await pointAt(rendered, 370, 100)

    expect(
      Number(
        rendered.svg.querySelector('line.mira-cursor')?.getAttribute('x1'),
      ),
    ).toBe(rendered.chart.positions()[2]!)

    await leave(rendered)

    expect(cursorOf(rendered.svg)).toEqual([])
  })

  for (const kind of ['line', 'bar'] as const) {
    it(`lets the pointer through, to what is drawn under it, in a ${kind} chart`, async () => {
      const rendered = await render(kind)

      await pointAt(rendered, 200, 100)

      expect(
        styleOf(rendered.svg, '.mira-cursor, .mira-cursor-band').pointerEvents,
      ).toBe('none')
    })
  }

  it('keeps the ends of its band square with the plot, whatever caps the page gives lines', async () => {
    const rendered = await render('bar', 'stroke-linecap: round')

    await pointAt(rendered, 200, 100)

    expect(styleOf(rendered.svg, 'line.mira-cursor-band').strokeLinecap).toBe(
      'butt',
    )
  })

  it('draws its line in --mira-cursor-color', async () => {
    const rendered = await render('line', '--mira-cursor-color: rgb(1, 2, 3)')

    await pointAt(rendered, 200, 100)

    expect(styleOf(rendered.svg, 'line.mira-cursor').stroke).toBe(
      'rgb(1, 2, 3)',
    )
  })

  it('draws its band in --mira-cursor-color, at 25%', async () => {
    const rendered = await render('bar', '--mira-cursor-color: rgb(1, 2, 3)')

    await pointAt(rendered, 200, 100)

    const band = styleOf(rendered.svg, 'line.mira-cursor-band')

    expect(band.stroke).toBe('rgb(1, 2, 3)')
    expect(band.strokeOpacity).toBe('0.25')
  })

  for (const [scheme, color] of [
    ['light', 'rgb(153, 153, 153)'],
    ['dark', 'rgb(102, 102, 102)'],
  ]) {
    it(`draws its line in ${color} without --mira-cursor-color, on a ${scheme} page`, async () => {
      const rendered = await render('line', `color-scheme: ${scheme}`)

      await pointAt(rendered, 200, 100)

      expect(styleOf(rendered.svg, 'line.mira-cursor').stroke).toBe(color)
    })

    it(`draws its band in ${color} without --mira-cursor-color, on a ${scheme} page`, async () => {
      const rendered = await render('bar', `color-scheme: ${scheme}`)

      await pointAt(rendered, 200, 100)

      expect(styleOf(rendered.svg, 'line.mira-cursor-band').stroke).toBe(color)
    })
  }
})
