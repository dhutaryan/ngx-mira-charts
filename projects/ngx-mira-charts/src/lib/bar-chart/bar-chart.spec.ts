import { signal } from '@angular/core'

import {
  type RenderedChart,
  moveTo,
  pointAt,
  renderChart,
  tickValues,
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

  describe('horizontal', () => {
    const appliances = [
      { appliance: 'Heat pump', usage: 43 },
      { appliance: 'Car', usage: 87 },
      { appliance: 'Fridge', usage: 60 },
    ]

    // A 400 by 200 chart with its bars across: a plot from 10 to 380 across
    // and from 10 to 190 down, with a band per datum, 60px tall for three.
    async function renderAcross(
      data: object[],
      content = '<mira-bar dataKey="usage" />',
    ): Promise<RenderedChart & { chart: MiraBarChart }> {
      const rendered = await renderChart(
        `
          <mira-bar-chart horizontal [data]="data" [width]="400" [height]="200">
            ${content}
          </mira-bar-chart>
        `,
        { data },
      )

      return { ...rendered, chart: rendered.chart as MiraBarChart }
    }

    it('lays a band per datum down the plot, the first datum at the top', async () => {
      const { chart } = await renderAcross(appliances)
      const scale = chart.yScale()

      expect(chart.bandwidth()).toBe(60)
      expect(chart.positions()).toEqual([40, 100, 160])
      expect(scale.type).toBe('category')
      expect(scale.domain).toEqual([-0.5, 2.5])
      expect(scale.ticks.map((tick) => tick.offset)).toEqual([40, 100, 160])
      // The second band runs from 70 down to 130.
      expect(scale.invert(70)).toBeCloseTo(0.5, 10)
      expect(scale.invert(130)).toBeCloseTo(1.5, 10)
    })

    it('places the values along x, from zero at the left of the plot, rounded out to round ticks', async () => {
      const { chart } = await renderAcross(appliances)
      const scale = chart.xScale()

      expect(scale.type).toBe('number')
      expect(scale.domain).toEqual([0, 100])
      expect(tickValues(scale.ticks)).toEqual([0, 20, 40, 60, 80, 100])
      expect(scale(0)).toBe(10)
      expect(scale(100)).toBe(380)
    })

    it('reaches left of zero for values below zero', async () => {
      const { chart } = await renderAcross([{ usage: -35 }, { usage: 87 }])
      const scale = chart.xScale()

      expect(tickValues(scale.ticks)).toEqual([
        -40, -20, 0, 20, 40, 60, 80, 100,
      ])
      expect(scale(-40)).toBe(10)
    })

    it('takes about as many ticks along x as the x axis asks for', async () => {
      const { chart } = await renderAcross(
        appliances,
        `
          <mira-x-axis [tickCount]="2" />
          <mira-bar dataKey="usage" />
        `,
      )

      expect(tickValues(chart.xScale().ticks)).toEqual([0, 50, 100])
    })

    it('runs the values between the ends of the x axis', async () => {
      const { chart } = await renderAcross(
        appliances,
        `
          <mira-x-axis min="20" max="100" />
          <mira-bar dataKey="usage" />
        `,
      )
      const scale = chart.xScale()

      expect(scale.domain).toEqual([20, 100])
      expect(tickValues(scale.ticks)).toEqual([20, 40, 60, 80, 100])
      expect(scale(20)).toBe(10)
      expect(scale(100)).toBe(380)
    })

    it('rounds the values out at an end the x axis is not given, with zero', async () => {
      const { chart } = await renderAcross(
        appliances,
        `
          <mira-x-axis max="90" />
          <mira-bar dataKey="usage" />
        `,
      )

      expect(chart.xScale().domain).toEqual([0, 90])
    })

    it('marks zero alone along x for values that are all zero', async () => {
      const { chart } = await renderAcross([{ usage: 0 }, { usage: 0 }])

      expect(chart.xScale().domain).toEqual([0, 1])
      expect(tickValues(chart.xScale().ticks)).toEqual([0])
    })

    it('runs from 0 to 1 along x, with no ticks, without values', async () => {
      const { chart } = await renderAcross([{}, {}])

      expect(chart.xScale().domain).toEqual([0, 1])
      expect(chart.xScale().ticks).toEqual([])
    })

    it('places the values along x whatever the type of the x axis', async () => {
      const { chart } = await renderAcross(
        appliances,
        `
          <mira-x-axis type="number" dataKey="usage" />
          <mira-bar dataKey="usage" />
        `,
      )

      expect(tickValues(chart.xScale().ticks)).toEqual([0, 20, 40, 60, 80, 100])
      // 150px down the plot, over the x axis: 50 a band.
      expect(chart.positions()).toEqual([35, 85, 135])
      expect(chart.labels()).toEqual(['0', '1', '2'])
    })

    it('takes no ends from the y axis, which labels the data', async () => {
      const { chart } = await renderAcross(
        appliances,
        `
          <mira-x-axis />
          <mira-y-axis min="1" max="2" [includeZero]="false" />
          <mira-bar dataKey="usage" />
        `,
      )

      expect(tickValues(chart.xScale().ticks)).toEqual([0, 20, 40, 60, 80, 100])
      expect(tickValues(chart.yScale().ticks)).toEqual([0, 1, 2])
    })

    it('gives the right y scale the places of the y scale', async () => {
      const { chart } = await renderAcross(appliances)

      expect(chart.rightYScale()).toBe(chart.yScale())
    })

    it('makes the datum whose band the pointer is in the active one, wherever it is across the plot', async () => {
      const rendered = await renderAcross(appliances)

      await pointAt(rendered, 300, 72)

      expect(rendered.chart.active()).toEqual({
        index: 1,
        datum: appliances[1],
        position: 100,
        label: '1',
      })

      await pointAt(rendered, 15, 128)

      expect(rendered.chart.activeIndex()).toBe(1)

      await pointAt(rendered, 300, 68)

      expect(rendered.chart.activeIndex()).toBe(0)
    })

    it('finds a datum without a value too: it is a place on the axis', async () => {
      const rendered = await renderAcross([{ usage: 3 }, {}, { usage: 4 }])

      await pointAt(rendered, 200, 100)

      expect(rendered.chart.activeIndex()).toBe(1)
    })

    it('labels the data by the dataKey of the y axis, not the x axis', async () => {
      const { chart } = await renderAcross(
        appliances,
        `
          <mira-x-axis dataKey="usage" />
          <mira-y-axis dataKey="appliance" />
          <mira-bar dataKey="usage" />
        `,
      )

      expect(chart.labels()).toEqual(['Heat pump', 'Car', 'Fridge'])
    })

    it('labels the data by the dataKey of a right y axis, beside a left one without one', async () => {
      const { chart } = await renderAcross(
        appliances,
        `
          <mira-y-axis />
          <mira-y-axis position="right" dataKey="appliance" />
          <mira-bar dataKey="usage" />
        `,
      )

      expect(chart.labels()).toEqual(['Heat pump', 'Car', 'Fridge'])
    })

    it('labels the data by the dataKey of the left y axis over the right one', async () => {
      const { chart } = await renderAcross(
        appliances,
        `
          <mira-y-axis dataKey="appliance" />
          <mira-y-axis position="right" dataKey="usage" />
          <mira-bar dataKey="usage" />
        `,
      )

      expect(chart.labels()).toEqual(['Heat pump', 'Car', 'Fridge'])
    })

    // Each axis writes its own side's name before what it takes.
    for (const [which, axes, labels] of [
      [
        'the left y axis, where both have a dataKey',
        `
          <mira-y-axis dataKey="appliance" [tickFormat]="left" />
          <mira-y-axis position="right" dataKey="usage" [tickFormat]="right" />
        `,
        ['left Heat pump', 'left Car', 'left Fridge'],
      ],
      [
        'the right y axis, where it alone has a dataKey',
        `
          <mira-y-axis [tickFormat]="left" />
          <mira-y-axis position="right" dataKey="appliance" [tickFormat]="right" />
        `,
        ['right Heat pump', 'right Car', 'right Fridge'],
      ],
      [
        'the left y axis, where neither has a dataKey',
        `
          <mira-y-axis [tickFormat]="left" />
          <mira-y-axis position="right" [tickFormat]="right" />
        `,
        ['left 0', 'left 1', 'left 2'],
      ],
      [
        'a right y axis alone, without a dataKey',
        '<mira-y-axis position="right" [tickFormat]="right" />',
        ['right 0', 'right 1', 'right 2'],
      ],
    ] as const) {
      it(`labels the data as tickFormat writes them of ${which}, not of the x axis`, async () => {
        const { chart } = await renderChart(
          `
            <mira-bar-chart horizontal [data]="data">
              <mira-x-axis [tickFormat]="across" [labelFormat]="across" />
              ${axes}
              <mira-bar dataKey="usage" />
            </mira-bar-chart>
          `,
          {
            data: appliances,
            left: (value: unknown) => `left ${value}`,
            right: (value: unknown) => `right ${value}`,
            across: (value: unknown) => `across ${value}`,
          },
        )

        expect(chart.labels()).toEqual(labels)
      })
    }

    it('labels the data by their indexes without a dataKey on a y axis', async () => {
      const { chart } = await renderAcross(
        appliances,
        `
          <mira-x-axis dataKey="appliance" />
          <mira-bar dataKey="usage" />
        `,
      )

      expect(chart.labels()).toEqual(['0', '1', '2'])
    })

    it('throws for a series measured on the right, hidden too', async () => {
      const report = spyOn(console, 'error')

      await expectAsync(
        renderAcross(
          appliances,
          `
            <mira-x-axis />
            <mira-bar dataKey="usage" />
            <mira-bar dataKey="usage" yAxis="right" [hidden]="true" />
          `,
        ),
      ).toBeRejectedWithError(
        'A horizontal <mira-bar-chart> measures every series along x, on one scale: give its series no yAxis="right".',
      )
      expect(report).toHaveBeenCalled()
    })

    describe('turned on and off', () => {
      // A chart that moves its series for 1000ms, set on the chart, which
      // goes before the host's 0s.
      async function render() {
        const horizontal = signal(false)
        const data = signal<object[]>(appliances)
        const tickCount = signal(5)
        const rendered = await renderChart(
          `
            <mira-bar-chart
              [horizontal]="horizontal()"
              [data]="data()"
              [width]="400"
              [height]="200"
              [style.--mira-animation-duration]="'1000ms'"
            >
              <mira-x-axis [tickCount]="tickCount()" />
              <mira-bar dataKey="usage" />
            </mira-bar-chart>
          `,
          { horizontal, data, tickCount },
        )

        return { ...rendered, horizontal, data, tickCount }
      }

      it('lays the data out down y as it turns horizontal, and along x again as it turns back, with the bars in place at once', async () => {
        const rendered = await render()
        const along = rendered.chart.positions()

        rendered.horizontal.set(true)
        await rendered.fixture.whenStable()

        // 150px down the plot, over the x axis: 50 a band.
        expect(rendered.chart.positions()).toEqual([35, 85, 135])
        expect(rendered.chart.yScale().type).toBe('category')
        expect(rendered.chart.xScale().type).toBe('number')
        expect(rendered.chart.animationProgress()).toBe(1)

        rendered.horizontal.set(false)
        await rendered.fixture.whenStable()

        expect(rendered.chart.positions()).toEqual(along)
        expect(rendered.chart.yScale().type).toBe('number')
        expect(rendered.chart.animationProgress()).toBe(1)
      })

      it('puts the bars in place at once as the chart turns along with new data', async () => {
        const rendered = await render()

        rendered.horizontal.set(true)
        rendered.data.set([{ usage: 30 }, { usage: 87 }, { usage: 60 }])
        await rendered.fixture.whenStable()

        expect(rendered.chart.positions()).toEqual([35, 85, 135])
        expect(rendered.chart.animationProgress()).toBe(1)
      })

      it('moves the bars as the data change', async () => {
        const rendered = await render()

        rendered.horizontal.set(true)
        await rendered.fixture.whenStable()
        rendered.data.set([{ usage: 30 }, { usage: 87 }, { usage: 60 }])
        await rendered.fixture.whenStable()

        expect(rendered.chart.animationProgress()).toBe(0)
      })

      it('puts the bars in place at once as the x axis asks for another count of ticks, in the middle of a move too', async () => {
        const rendered = await render()

        rendered.horizontal.set(true)
        await rendered.fixture.whenStable()
        rendered.data.set([{ usage: 30 }, { usage: 87 }, { usage: 60 }])
        await rendered.fixture.whenStable()
        await moveTo(rendered, 500)

        // The x scale alone changes: the spans, the places down y and the
        // size stay as they are.
        rendered.tickCount.set(2)
        await rendered.fixture.whenStable()

        expect(tickValues(rendered.chart.xScale().ticks)).toEqual([0, 50, 100])
        expect(rendered.chart.animationProgress()).toBe(1)
      })
    })
  })
})
