import { renderChart } from '../../spec-helpers/chart'

describe('MiraLineChart', () => {
  // A 400 by 200 chart: a plot from 10 to 380 across, or from 70 with a y
  // axis.
  function render(
    data: object[],
    content = '',
  ): ReturnType<typeof renderChart> {
    return renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          ${content}
        </mira-line-chart>
      `,
      { data },
    )
  }

  it('puts a point per datum, from the left edge of the plot to its right', async () => {
    const { chart } = await render([{}, {}, {}])

    expect(chart.positions()).toEqual([10, 195, 380])
  })

  it('puts the points across the plot the y axis leaves', async () => {
    const { chart } = await render([{}, {}, {}], '<mira-y-axis />')

    expect(chart.positions()).toEqual([70, 225, 380])
  })

  it('puts a single point in the middle of the plot', async () => {
    const { chart } = await render([{}])

    expect(chart.positions()).toEqual([195])
  })

  it('has no points without data', async () => {
    const { chart } = await render([])

    expect(chart.positions()).toEqual([])
  })

  it('places the data by index on its x scale, with a tick at each datum', async () => {
    const { chart } = await render([{}, {}, {}])
    const scale = chart.xScale()

    expect(scale.type).toBe('category')
    expect(scale.domain).toEqual([0, 2])
    expect(scale(1)).toBe(195)
    expect(scale.ticks).toEqual([
      { value: 0, offset: 10 },
      { value: 1, offset: 195 },
      { value: 2, offset: 380 },
    ])
  })

  it('gives back the index at an x, with a fraction between two data', async () => {
    const { chart } = await render([{}, {}, {}])

    expect(chart.xScale().invert(195)).toBe(1)
    expect(chart.xScale().invert(102.5)).toBe(0.5)
  })
})
