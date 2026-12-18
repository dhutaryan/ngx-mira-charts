import {
  type RenderedChart,
  measureTenEach,
  renderChart,
  styleOf,
} from '../../../spec-helpers/chart'

type Line = { x1: number; x2: number; y1: number; y2: number }

// The grid's lines across and its lines down, told apart by their shape.
function gridOf(svg: SVGSVGElement): { across: Line[]; down: Line[] } {
  const lines = Array.from(
    svg.querySelectorAll('g.mira-cartesian-grid line'),
    (line): Line => ({
      x1: Number(line.getAttribute('x1')),
      x2: Number(line.getAttribute('x2')),
      y1: Number(line.getAttribute('y1')),
      y2: Number(line.getAttribute('y2')),
    }),
  )

  return {
    across: lines.filter(({ y1, y2 }) => y1 === y2),
    down: lines.filter(({ x1, x2 }) => x1 === x2),
  }
}

describe('MiraCartesianGrid', () => {
  const day = [{ solar: 3 }, { solar: 87 }, { solar: 40 }]

  // Renders `grid` in a 400 by 200 line chart of `day`, in a div with
  // `style`, for what the chart inherits, such as its colors.
  function render(
    grid = '<mira-cartesian-grid />',
    style = '',
  ): Promise<RenderedChart> {
    return renderChart(
      `
        <div [style]="style">
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            ${grid}
            <mira-line dataKey="solar" />
          </mira-line-chart>
        </div>
      `,
      { day, style },
    )
  }

  // A home's usage in kWh on the left, and the price of a kWh on the right:
  // 0 to 500 in 5 steps, and 0 to 0.35 in 7.
  function renderSides({ usageHidden = false } = {}): Promise<RenderedChart> {
    return renderChart(
      `
        <mira-line-chart [data]="months" [width]="400" [height]="200">
          <mira-cartesian-grid />
          <mira-line dataKey="usage" [hidden]="usageHidden" />
          <mira-line dataKey="price" yAxis="right" />
        </mira-line-chart>
      `,
      {
        months: [
          { usage: 410, price: 0.31 },
          { usage: 380, price: 0.24 },
        ],
        usageHidden,
      },
    )
  }

  // Lines across at each tick of a scale, as the chart places them.
  function acrossAt(
    { chart }: RenderedChart,
    ticks: ReadonlyArray<{ offset: number }>,
  ): Line[] {
    const { left, width } = chart.plot()

    return ticks.map(({ offset }) => ({
      x1: left,
      x2: left + width,
      y1: offset,
      y2: offset,
    }))
  }

  it('draws a line across the plot at each tick of the y scale', async () => {
    const { chart, svg } = await render()
    const { left, width } = chart.plot()

    expect(gridOf(svg).across).toEqual(
      chart.yScale().ticks.map(({ offset }) => ({
        x1: left,
        x2: left + width,
        y1: offset,
        y2: offset,
      })),
    )
  })

  it("draws its lines across at the left y scale's ticks, not the right one's", async () => {
    const rendered = await renderSides()

    expect(gridOf(rendered.svg).across.length).toBe(6)
    expect(gridOf(rendered.svg).across).toEqual(
      acrossAt(rendered, rendered.chart.yScale().ticks),
    )
  })

  it("draws its lines across at the right y scale's ticks while the left side has no values", async () => {
    const rendered = await renderSides({ usageHidden: true })

    expect(rendered.chart.yScale().ticks).toEqual([])
    expect(gridOf(rendered.svg).across.length).toBe(8)
    expect(gridOf(rendered.svg).across).toEqual(
      acrossAt(rendered, rendered.chart.rightYScale().ticks),
    )
  })

  it("draws its lines across at the right y scale's ticks while the left side's values are all zero", async () => {
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="months" [width]="400" [height]="200">
          <mira-cartesian-grid />
          <mira-line dataKey="usage" />
          <mira-line dataKey="price" yAxis="right" />
        </mira-line-chart>
      `,
      {
        months: [
          { usage: 0, price: 0.31 },
          { usage: 0, price: 0.24 },
        ],
      },
    )

    expect(rendered.chart.yScale().ticks.map(({ value }) => value)).toEqual([0])
    expect(gridOf(rendered.svg).across).toEqual(
      acrossAt(rendered, rendered.chart.rightYScale().ticks),
    )
    expect(gridOf(rendered.svg).across.length).toBe(8)
  })

  it("keeps to the left y scale's ticks where its values are all below zero", async () => {
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="months" [width]="400" [height]="200">
          <mira-cartesian-grid />
          <mira-line dataKey="balance" />
          <mira-line dataKey="price" yAxis="right" />
        </mira-line-chart>
      `,
      {
        months: [
          { balance: -410, price: -0.31 },
          { balance: -380, price: -0.24 },
        ],
      },
    )

    expect(gridOf(rendered.svg).across.length).toBe(6)
    expect(gridOf(rendered.svg).across).toEqual(
      acrossAt(rendered, rendered.chart.yScale().ticks),
    )
  })

  // Between its ends, 380 to 420, one round value: 400.
  it("keeps to the left y scale's ticks where it has one alone, other than at zero", async () => {
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="months" [width]="400" [height]="200">
          <mira-cartesian-grid />
          <mira-y-axis min="380" max="420" tickCount="1" />
          <mira-line dataKey="usage" />
          <mira-line dataKey="price" yAxis="right" />
        </mira-line-chart>
      `,
      {
        months: [
          { usage: 410, price: 0.31 },
          { usage: 390, price: 0.24 },
        ],
      },
    )

    expect(rendered.chart.yScale().ticks.map(({ value }) => value)).toEqual([
      400,
    ])
    expect(gridOf(rendered.svg).across).toEqual(
      acrossAt(rendered, rendered.chart.yScale().ticks),
    )
  })

  it('draws no lines across without values on either side', async () => {
    const { svg } = await renderChart(
      `
        <mira-line-chart [data]="[]" [width]="400" [height]="200">
          <mira-cartesian-grid />
          <mira-line dataKey="usage" />
          <mira-line dataKey="price" yAxis="right" />
        </mira-line-chart>
      `,
    )

    expect(gridOf(svg).across).toEqual([])
  })

  it('draws a line down the plot at each datum', async () => {
    const { chart, svg } = await render()
    const { top, height } = chart.plot()

    expect(gridOf(svg).down).toEqual(
      chart.positions().map((x) => ({
        x1: x!,
        x2: x!,
        y1: top,
        y2: top + height,
      })),
    )
  })

  describe('with many data', () => {
    // December, a datum a day, '1' to '31'.
    const december = Array.from({ length: 31 }, (_, index) => ({
      day: String(index + 1),
      solar: 12,
    }))

    // Lines down at `positions`, as the chart places them.
    function downAt(
      { chart }: RenderedChart,
      positions: ReadonlyArray<number | null>,
    ): Line[] {
      const { top, height } = chart.plot()

      return positions.map((x) => ({
        x1: x!,
        x2: x!,
        y1: top,
        y2: top + height,
      }))
    }

    it('draws lines down only at the data whose labels the x axis keeps', async () => {
      // Each character 10px wide: every third day's label has room.
      measureTenEach()

      const rendered = await renderChart(
        `
          <mira-line-chart [data]="december" [width]="400" [height]="200">
            <mira-cartesian-grid />
            <mira-x-axis dataKey="day" />
          </mira-line-chart>
        `,
        { december },
      )
      const positions = rendered.chart.positions()

      expect(gridOf(rendered.svg).down).toEqual(
        downAt(
          rendered,
          positions.filter((_, index) => index % 3 === 0),
        ),
      )
    })

    it('draws lines across only at the bars whose labels the y axis keeps, in a horizontal bar chart', async () => {
      // 12px labels, 6px between them, and a band 6px tall for each: every
      // third has room.
      const rendered = await renderChart(
        `
          <mira-bar-chart horizontal [data]="december" [width]="400" [height]="200">
            <mira-cartesian-grid />
            <mira-y-axis dataKey="day" />
            <mira-bar dataKey="solar" />
          </mira-bar-chart>
        `,
        { december: december.slice(0, 30) },
      )

      expect(gridOf(rendered.svg).across).toEqual(
        acrossAt(
          rendered,
          rendered.chart
            .positions()
            .filter((_, index) => index % 3 === 0)
            .map((offset) => ({ offset: offset! })),
        ),
      )
    })

    it('draws a line down at each of them without an x axis, however close', async () => {
      // A datum every 3.7px.
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-cartesian-grid />
          </mira-line-chart>
        `,
        { data: Array.from({ length: 101 }, () => ({ solar: 12 })) },
      )

      expect(gridOf(rendered.svg).down).toEqual(
        downAt(rendered, rendered.chart.positions()),
      )
    })
  })

  it('draws a line down the plot at each tick of a number axis', async () => {
    const { chart, svg } = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-cartesian-grid />
          <mira-x-axis type="number" dataKey="day" />
        </mira-line-chart>
      `,
      { data: [{ day: 3 }, { day: 20 }, { day: 47 }] },
    )
    const { top, height } = chart.plot()

    expect(gridOf(svg).down).toEqual(
      [10, 20, 30, 40].map((value) => ({
        x1: chart.xScale()(value),
        x2: chart.xScale()(value),
        y1: top,
        y2: top + height,
      })),
    )
  })

  it('draws no lines across with horizontal="false"', async () => {
    const { svg } = await render('<mira-cartesian-grid horizontal="false" />')

    expect(gridOf(svg).across).toEqual([])
    expect(gridOf(svg).down.length).toBe(3)
  })

  it('draws no lines down with vertical="false"', async () => {
    const { chart, svg } = await render(
      '<mira-cartesian-grid vertical="false" />',
    )

    expect(gridOf(svg).down).toEqual([])
    expect(gridOf(svg).across.length).toBe(chart.yScale().ticks.length)
  })

  it('dashes its lines with strokeDasharray', async () => {
    const { svg } = await render(
      '<mira-cartesian-grid strokeDasharray="3 3" />',
    )

    expect(
      svg
        .querySelector('g.mira-cartesian-grid')
        ?.getAttribute('stroke-dasharray'),
    ).toBe('3 3')
    expect(styleOf(svg, 'g.mira-cartesian-grid line').strokeDasharray).toBe(
      '3px, 3px',
    )
  })

  it('draws its lines solid without strokeDasharray', async () => {
    const { svg } = await render()

    expect(
      svg
        .querySelector('g.mira-cartesian-grid')
        ?.hasAttribute('stroke-dasharray'),
    ).toBeFalse()
  })

  it('draws in --mira-grid-color', async () => {
    const { svg } = await render(undefined, '--mira-grid-color: rgb(1, 2, 3)')

    expect(styleOf(svg, 'g.mira-cartesian-grid line').stroke).toBe(
      'rgb(1, 2, 3)',
    )
  })

  for (const [scheme, color] of [
    ['light', 'rgb(204, 204, 204)'],
    ['dark', 'rgb(51, 51, 51)'],
  ]) {
    it(`draws in ${color} without --mira-grid-color, on a ${scheme} page`, async () => {
      const { svg } = await render(undefined, `color-scheme: ${scheme}`)

      expect(styleOf(svg, 'g.mira-cartesian-grid line').stroke).toBe(color)
    })
  }

  it('draws lines across at each band and lines down at the round values in a horizontal bar chart', async () => {
    const { chart, svg } = await renderChart(
      `
        <mira-bar-chart
          horizontal
          [data]="appliances"
          [width]="400"
          [height]="200"
        >
          <mira-cartesian-grid />
          <mira-bar dataKey="usage" />
        </mira-bar-chart>
      `,
      { appliances: [{ usage: 43 }, { usage: 87 }, { usage: 60 }] },
    )
    const x = chart.xScale()

    // A plot from 10 to 380 across and from 10 to 190 down, a band 60px
    // tall for each datum.
    expect(gridOf(svg)).toEqual({
      across: [40, 100, 160].map((y) => ({ x1: 10, x2: 380, y1: y, y2: y })),
      down: [0, 20, 40, 60, 80, 100].map((value) => ({
        x1: x(value),
        x2: x(value),
        y1: 10,
        y2: 190,
      })),
    })
  })
})
