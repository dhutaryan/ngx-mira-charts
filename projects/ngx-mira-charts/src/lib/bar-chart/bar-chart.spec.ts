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

    expect(chart.bandwidth()).toBe(74)
    expect(chart.positions()).toEqual([47, 121, 195, 269, 343])
  })

  it('splits the plot the y axis leaves', async () => {
    const { chart } = await render([{}, {}, {}, {}, {}], '<mira-y-axis />')

    expect(chart.bandwidth()).toBe(62)
    expect(chart.positions()).toEqual([101, 163, 225, 287, 349])
  })

  it('places the data by index on its x scale, from half an index before the first', async () => {
    const { chart } = await render([{}, {}, {}, {}, {}])
    const scale = chart.xScale()

    expect(scale.type).toBe('category')
    expect(scale.domain).toEqual([-0.5, 4.5])
    expect(scale.ticks.map((tick) => tick.offset)).toEqual([
      47, 121, 195, 269, 343,
    ])
    // The second band runs from 84 to 158, its datum's index give or take
    // half an index.
    expect(scale.invert(84)).toBe(0.5)
    expect(scale.invert(158)).toBe(1.5)
  })

  it('has no bands, and no band width, without data', async () => {
    const { chart } = await render([])

    expect(chart.bandwidth()).toBe(0)
    expect(chart.positions()).toEqual([])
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
