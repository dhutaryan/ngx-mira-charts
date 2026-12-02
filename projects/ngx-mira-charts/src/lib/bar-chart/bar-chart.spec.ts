import {
  type RenderedChart,
  pointAt,
  renderChart,
} from '../../spec-helpers/chart'
import type { MiraBarChart } from './bar-chart'

describe('MiraBarChart', () => {
  // A 400 by 200 chart: a plot from 10 to 380 across, or from 70 with a y
  // axis.
  async function render(
    data: object[],
    content = '',
  ): Promise<RenderedChart & { chart: MiraBarChart }> {
    const rendered = await renderChart(
      `
        <mira-bar-chart [data]="data" [width]="400" [height]="200">
          ${content}
        </mira-bar-chart>
      `,
      { data },
    )

    return { ...rendered, chart: rendered.chart as MiraBarChart }
  }

  it('splits the plot into a band per datum, each datum in the middle of its band', async () => {
    const { chart } = await render([{}, {}, {}, {}, {}])

    expect(chart.xBandwidth()).toBe(74)
    expect(chart.xPositions()).toEqual([47, 121, 195, 269, 343])
  })

  it('splits the plot the y axis leaves', async () => {
    const { chart } = await render([{}, {}, {}, {}, {}], '<mira-y-axis />')

    expect(chart.xBandwidth()).toBe(62)
    expect(chart.xPositions()).toEqual([101, 163, 225, 287, 349])
  })

  it('has no bands, and no band width, without data', async () => {
    const { chart } = await render([])

    expect(chart.xBandwidth()).toBe(0)
    expect(chart.xPositions()).toEqual([])
  })

  it('makes the datum whose band the pointer is in the active one', async () => {
    // The second band runs from 84 to 158.
    const rendered = await render([{}, {}, {}, {}, {}])

    await pointAt(rendered, 86, 100)

    expect(rendered.chart.activeIndex()).toBe(1)

    await pointAt(rendered, 156, 100)

    expect(rendered.chart.activeIndex()).toBe(1)
  })
})
