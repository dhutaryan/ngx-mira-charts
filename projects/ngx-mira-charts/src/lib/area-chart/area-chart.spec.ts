import { renderChart } from '../../spec-helpers/chart'

describe('MiraAreaChart', () => {
  // A 400 by 200 chart: a plot from 10 to 380 across, or from 70 with a y
  // axis.
  function render(
    data: object[],
    content = '',
  ): ReturnType<typeof renderChart> {
    return renderChart(
      `
        <mira-area-chart [data]="data" [width]="400" [height]="200">
          ${content}
        </mira-area-chart>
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

  it('has no bands: each datum is a point', async () => {
    const { chart } = await render([{}, {}, {}])

    expect(chart.xBandwidth).toBeUndefined()
  })

  it('draws a line in it, through its points', async () => {
    const { svg } = await render(
      [{ solar: 1 }, { solar: 3 }, { solar: 2 }],
      '<mira-line dataKey="solar" />',
    )

    // At x 10, 195 and 380; a y scale from 0 at the plot's bottom, 190, to 3
    // at its top, 10: 60px a unit.
    expect(svg.querySelector('path.mira-line-curve')?.getAttribute('d')).toBe(
      'M10,130L195,10L380,70',
    )
  })
})
