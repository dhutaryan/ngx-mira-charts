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

    expect(chart.xPositions()).toEqual([10, 195, 380])
  })

  it('puts the points across the plot the y axis leaves', async () => {
    const { chart } = await render([{}, {}, {}], '<mira-y-axis />')

    expect(chart.xPositions()).toEqual([70, 225, 380])
  })

  it('puts a single point in the middle of the plot', async () => {
    const { chart } = await render([{}])

    expect(chart.xPositions()).toEqual([195])
  })

  it('has no points without data', async () => {
    const { chart } = await render([])

    expect(chart.xPositions()).toEqual([])
  })
})
