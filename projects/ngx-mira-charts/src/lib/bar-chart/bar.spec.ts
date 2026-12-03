import { signal } from '@angular/core'

import { type RenderedChart, renderChart } from '../../spec-helpers/chart'
import type { MiraBarChart } from './bar-chart'

type Rect = { x: number; y: number; width: number; height: number }

// To the thousandth of a px, so that floating point can't tell apart two
// ways of reaching one place.
function round(value: number): number {
  return Math.round(value * 1000) / 1000
}

function rect(x: number, y: number, width: number, height: number): Rect {
  return {
    x: round(x),
    y: round(y),
    width: round(width),
    height: round(height),
  }
}

// The rects of each series of bars, in the order of the svg.
function bars(svg: SVGSVGElement): Rect[][] {
  return Array.from(svg.querySelectorAll('g.mira-bar'), (group) =>
    Array.from(group.querySelectorAll('rect'), (element) =>
      rect(
        ...(['x', 'y', 'width', 'height'].map((name) =>
          Number(element.getAttribute(name)),
        ) as [number, number, number, number]),
      ),
    ),
  )
}

// Where the bars of a series start and how wide they are.
function slots(series: Rect[]): Array<{ x: number; width: number }> {
  return series.map(({ x, width }) => ({ x, width }))
}

describe('MiraBar', () => {
  const year = [
    { month: 'Jan', solar: 10, usage: 30, wind: 5 },
    { month: 'Feb', solar: 50, usage: 45, wind: 15 },
    { month: 'Mar', solar: 87, usage: 60, wind: 25 },
    { month: 'Apr', solar: 40, usage: 25, wind: 35 },
    { month: 'May', solar: 20, usage: 70, wind: 45 },
  ]

  // Renders `content` in a 400 by 200 bar chart of `data`.
  function render(
    content: string,
    data: object[] = year,
  ): Promise<RenderedChart> {
    return renderChart(
      `
        <mira-bar-chart [data]="data" [width]="400" [height]="200">
          ${content}
        </mira-bar-chart>
      `,
      { data },
    )
  }

  // Where a datum's band starts, how wide the bands are, and where the chart
  // puts a value along y.
  function scales({ chart }: RenderedChart): {
    start: (index: number) => number
    bandwidth: number
    y: (value: number) => number
  } {
    const bandwidth = (chart as MiraBarChart).xBandwidth()
    const xs = chart.xPositions()

    return {
      start: (index) => xs[index] - bandwidth / 2,
      bandwidth,
      y: chart.yScale(),
    }
  }

  // Where `count` bars side by side start in the band of datum `index`, and
  // how wide they are, by bar.ts's rule for a band wide enough: they share
  // its middle 80%, 4px apart.
  function slotsAt(
    rendered: RenderedChart,
    index: number,
    count: number,
  ): Array<{ x: number; width: number }> {
    const { start, bandwidth } = scales(rendered)
    const width = (0.8 * bandwidth - (count - 1) * 4) / count

    return Array.from({ length: count }, (_, rank) => ({
      x: round(start(index) + 0.1 * bandwidth + rank * (width + 4)),
      width: round(width),
    }))
  }

  it('draws a bar from zero up to each value, in the middle 80% of its band', async () => {
    const rendered = await render('<mira-bar dataKey="solar" />')
    const { start, bandwidth, y } = scales(rendered)

    // 10% of the band is left on each side.
    expect(bars(rendered.svg)).toEqual([
      year.map(({ solar }, index) =>
        rect(
          start(index) + 0.1 * bandwidth,
          y(solar),
          0.8 * bandwidth,
          y(0) - y(solar),
        ),
      ),
    ])
  })

  it('draws a bar from zero down to a value below zero', async () => {
    const rendered = await render('<mira-bar dataKey="solar" />', [
      { solar: -30 },
      { solar: 60 },
    ])
    const { y } = scales(rendered)
    const [[below, above]] = bars(rendered.svg)

    expect({ y: below.y, height: below.height }).toEqual({
      y: round(y(0)),
      height: round(y(-30) - y(0)),
    })
    expect({ y: above.y, height: above.height }).toEqual({
      y: round(y(60)),
      height: round(y(0) - y(60)),
    })
  })

  it('draws no bar for a datum with no number to plot, and a flat one for zero', async () => {
    const rendered = await render('<mira-bar dataKey="solar" />', [
      { solar: 10 },
      { solar: null },
      { solar: 0 },
      { solar: 87 },
    ])
    const { start, bandwidth, y } = scales(rendered)
    const [solar] = bars(rendered.svg)

    expect(solar.map(({ x }) => x)).toEqual(
      [0, 2, 3].map((index) => round(start(index) + 0.1 * bandwidth)),
    )
    expect(solar[1]).toEqual(
      rect(start(2) + 0.1 * bandwidth, y(0), 0.8 * bandwidth, 0),
    )
  })

  describe('beside other bars', () => {
    it('shares the band with them, 4px apart, in the order they are written', async () => {
      const rendered = await render(`
        <mira-bar dataKey="solar" />
        <mira-bar dataKey="usage" />
        <mira-bar dataKey="wind" />
      `)

      expect(bars(rendered.svg).map(slots)).toEqual(
        [0, 1, 2].map((rank) =>
          year.map((_, index) => slotsAt(rendered, index, 3)[rank]),
        ),
      )
    })

    it('leaves its place empty for a datum it has no number for', async () => {
      const rendered = await render(
        `
          <mira-bar dataKey="solar" />
          <mira-bar dataKey="usage" />
        `,
        [
          { solar: 10, usage: 30 },
          { solar: null, usage: 45 },
        ],
      )
      const [solar, usage] = bars(rendered.svg)

      expect(solar.length).toBe(1)
      expect(slots(usage)[1]).toEqual(slotsAt(rendered, 1, 2)[1])
    })

    it('shrinks the gaps and the bars together in a narrow band', async () => {
      // 37 bands of 10px: three bars share 8px, too little for gaps of 4px.
      const rendered = await render(
        `
          <mira-bar dataKey="solar" />
          <mira-bar dataKey="usage" />
          <mira-bar dataKey="wind" />
        `,
        Array.from({ length: 37 }, () => ({ solar: 10, usage: 20, wind: 30 })),
      )
      const [[solar], [usage], [wind]] = bars(rendered.svg)

      expect(scales(rendered).bandwidth).toBe(10)
      expect(solar.width).toBeGreaterThan(0)

      // To the hundredth: worked out from positions rounded to the
      // thousandth, a gap can come out a thousandth off the widths.
      for (const gap of [
        usage.x - (solar.x + solar.width),
        wind.x - (usage.x + usage.width),
      ]) {
        expect(gap).toBeLessThan(4)
        expect(gap).toBeCloseTo(solar.width, 2)
      }

      expect(usage.width).toBeCloseTo(solar.width, 2)
      expect(wind.width).toBeCloseTo(solar.width, 2)
    })

    it("gives a hidden bar's room to the others, and takes it back once shown", async () => {
      const hidden = signal(true)
      const rendered = await renderChart(
        `
          <mira-bar-chart [data]="data" [width]="400" [height]="200">
            <mira-bar dataKey="solar" />
            <mira-bar dataKey="usage" [hidden]="hidden()" />
            <mira-bar dataKey="wind" />
          </mira-bar-chart>
        `,
        { data: year, hidden },
      )
      // The first datum's bar of each series shown.
      const firsts = (): Array<{ x: number; width: number }> =>
        bars(rendered.svg).map((series) => slots(series)[0])

      expect(firsts()).toEqual(slotsAt(rendered, 0, 2))

      hidden.set(false)
      await rendered.fixture.whenStable()

      expect(firsts()).toEqual(slotsAt(rendered, 0, 3))

      hidden.set(true)
      await rendered.fixture.whenStable()

      expect(firsts()).toEqual(slotsAt(rendered, 0, 2))
    })

    it('shares its band with bars only, not with the lines of the chart', async () => {
      const rendered = await render(`
        <mira-bar dataKey="solar" />
        <mira-line dataKey="usage" />
      `)
      const [solar] = bars(rendered.svg)

      expect(slots(solar)[0]).toEqual(slotsAt(rendered, 0, 1)[0])
    })
  })

  describe('in a stack', () => {
    it('stands on the end of the bar before it, in one place of the band', async () => {
      const rendered = await render(`
        <mira-bar dataKey="solar" stackId="power" />
        <mira-bar dataKey="usage" stackId="power" />
      `)
      const { start, bandwidth, y } = scales(rendered)
      const [solar, usage] = bars(rendered.svg)

      expect(solar).toEqual(
        year.map((row, index) =>
          rect(
            start(index) + 0.1 * bandwidth,
            y(row.solar),
            0.8 * bandwidth,
            y(0) - y(row.solar),
          ),
        ),
      )
      expect(usage).toEqual(
        year.map((row, index) =>
          rect(
            start(index) + 0.1 * bandwidth,
            y(row.solar + row.usage),
            0.8 * bandwidth,
            y(row.solar) - y(row.solar + row.usage),
          ),
        ),
      )
    })

    it('hangs a value below zero from zero, apart from the values above it', async () => {
      const rendered = await render(
        `
          <mira-bar dataKey="solar" stackId="power" />
          <mira-bar dataKey="export" stackId="power" />
          <mira-bar dataKey="usage" stackId="power" />
        `,
        [{ solar: 30, export: -20, usage: 10 }],
      )
      const { y } = scales(rendered)
      const [, [exported], [usage]] = bars(rendered.svg)

      expect({ y: exported.y, height: exported.height }).toEqual({
        y: round(y(0)),
        height: round(y(-20) - y(0)),
      })
      expect({ y: usage.y, height: usage.height }).toEqual({
        y: round(y(40)),
        height: round(y(30) - y(40)),
      })
    })

    it('draws no bar where it has no value, and the next bar rests on the one before it', async () => {
      const rendered = await render(
        `
          <mira-bar dataKey="solar" stackId="power" />
          <mira-bar dataKey="usage" stackId="power" />
          <mira-bar dataKey="wind" stackId="power" />
        `,
        [
          { solar: 10, usage: 30, wind: 5 },
          { solar: 50, usage: null, wind: 15 },
        ],
      )
      const { y } = scales(rendered)
      const [, usage, wind] = bars(rendered.svg)

      expect(usage.length).toBe(1)
      expect({ y: wind[1].y, height: wind[1].height }).toEqual({
        y: round(y(65)),
        height: round(y(50) - y(65)),
      })
    })

    it('takes one place per stack, beside bars without one, in the order their first bars are written', async () => {
      const rendered = await render(`
        <mira-bar dataKey="solar" stackId="a" />
        <mira-bar dataKey="usage" />
        <mira-bar dataKey="wind" stackId="a" />
      `)
      const [solar, usage, wind] = bars(rendered.svg).map(slots)
      const place = (rank: number): Array<{ x: number; width: number }> =>
        year.map((_, index) => slotsAt(rendered, index, 2)[rank])

      expect(solar).toEqual(place(0))
      expect(usage).toEqual(place(1))
      expect(wind).toEqual(place(0))
    })

    it('takes its place after a bar without a stack written before it', async () => {
      const rendered = await render(`
        <mira-bar dataKey="usage" />
        <mira-bar dataKey="solar" stackId="a" />
        <mira-bar dataKey="wind" stackId="a" />
      `)
      const [usage, solar, wind] = bars(rendered.svg).map(
        (series) => slots(series)[0],
      )
      const [first, second] = slotsAt(rendered, 0, 2)

      expect(usage).toEqual(first)
      expect(solar).toEqual(second)
      expect(wind).toEqual(second)
    })

    it('gives two bars of one key without a stack a place each', async () => {
      const rendered = await render(`
        <mira-bar dataKey="solar" />
        <mira-bar dataKey="solar" />
      `)

      expect(bars(rendered.svg).map((series) => slots(series)[0])).toEqual(
        slotsAt(rendered, 0, 2),
      )
    })

    it('keeps the place of its stack once the bar it came from is hidden', async () => {
      const hidden = signal(false)
      const rendered = await renderChart(
        `
          <mira-bar-chart [data]="data" [width]="400" [height]="200">
            <mira-bar dataKey="solar" stackId="a" [hidden]="hidden()" />
            <mira-bar dataKey="usage" />
            <mira-bar dataKey="wind" stackId="a" />
          </mira-bar-chart>
        `,
        { data: year, hidden },
      )

      hidden.set(true)
      await rendered.fixture.whenStable()

      const [usage, wind] = bars(rendered.svg).map((series) => slots(series)[0])

      expect(wind).toEqual(slotsAt(rendered, 0, 2)[0])
      expect(usage).toEqual(slotsAt(rendered, 0, 2)[1])
    })

    it('follows a stackId that changes, from two places to one and back', async () => {
      const stackId = signal('')
      const rendered = await renderChart(
        `
          <mira-bar-chart [data]="data" [width]="400" [height]="200">
            <mira-bar dataKey="solar" [stackId]="stackId()" />
            <mira-bar dataKey="usage" [stackId]="stackId()" />
          </mira-bar-chart>
        `,
        { data: year, stackId },
      )
      const firsts = (): Array<{ x: number; width: number }> =>
        bars(rendered.svg).map((series) => slots(series)[0])
      const [alone] = slotsAt(rendered, 0, 1)

      expect(firsts()).toEqual(slotsAt(rendered, 0, 2))

      stackId.set('power')
      await rendered.fixture.whenStable()

      expect(firsts()).toEqual([alone, alone])

      stackId.set('')
      await rendered.fixture.whenStable()

      expect(firsts()).toEqual(slotsAt(rendered, 0, 2))
    })

    it('stands beside the other bars with a stackId of ""', async () => {
      const rendered = await render(`
        <mira-bar dataKey="solar" stackId="" />
        <mira-bar dataKey="usage" stackId="" />
      `)

      expect(bars(rendered.svg).map((series) => slots(series)[0])).toEqual(
        slotsAt(rendered, 0, 2),
      )
    })
  })

  it("fills its bars with its fill, or else with the palette's first color free", async () => {
    // usage's fill takes no color from the palette, so solar gets its first;
    // an empty fill is none.
    const rendered = await render(`
      <mira-bar dataKey="usage" fill="#3b82f6" />
      <mira-bar dataKey="solar" />
      <mira-bar dataKey="solar" fill="" />
    `)

    expect(
      Array.from(rendered.svg.querySelectorAll('g.mira-bar'), (group) =>
        group.getAttribute('fill'),
      ),
    ).toEqual([
      '#3b82f6',
      'var(--_mira-palette-color-1)',
      'var(--_mira-palette-color-2)',
    ])
  })

  it('draws again as the data changes', async () => {
    const data = signal<object[]>(year)
    const rendered = await renderChart(
      `
        <mira-bar-chart [data]="data()" [width]="400" [height]="200">
          <mira-bar dataKey="solar" />
        </mira-bar-chart>
      `,
      { data },
    )

    data.set([{ solar: 80 }, { solar: 40 }])
    await rendered.fixture.whenStable()

    const { start, bandwidth, y } = scales(rendered)

    expect(bars(rendered.svg)).toEqual([
      [80, 40].map((value, index) =>
        rect(
          start(index) + 0.1 * bandwidth,
          y(value),
          0.8 * bandwidth,
          y(0) - y(value),
        ),
      ),
    ])
  })

  it("keeps each bar's element at its datum's place as values come and go", async () => {
    const data = signal<object[]>([{ solar: 10 }, { solar: 50 }, { solar: 87 }])
    const rendered = await renderChart(
      `
        <mira-bar-chart [data]="data()" [width]="400" [height]="200">
          <mira-bar dataKey="solar" />
        </mira-bar-chart>
      `,
      { data },
    )
    const rects = (): Element[] =>
      Array.from(rendered.svg.querySelectorAll('g.mira-bar rect'))
    const [first] = rects()

    // A datum comes at the end: every band narrows, and the bars stay.
    data.set([{ solar: 10 }, { solar: 50 }, { solar: 87 }, { solar: 30 }])
    await rendered.fixture.whenStable()

    expect(rects()[0]).toBe(first)

    const last = rects()[3]

    // The first datum loses its value: its bar goes, the others stay.
    data.set([{ solar: null }, { solar: 50 }, { solar: 87 }, { solar: 30 }])
    await rendered.fixture.whenStable()

    expect(rects().length).toBe(3)
    expect(rects()[2]).toBe(last)
  })

  it('throws in a chart without bands, such as a line chart', async () => {
    await expectAsync(
      renderChart(`
        <mira-line-chart>
          <mira-bar dataKey="solar" />
        </mira-line-chart>
      `),
    ).toBeRejectedWithError(
      '<mira-bar> must be inside a chart with bands, such as <mira-bar-chart>.',
    )
  })

  describe('as a series', () => {
    it('gives the tooltip and the legend its fill, a square and its name', async () => {
      const { chart } = await render(
        '<mira-bar dataKey="solar" name="Solar" fill="#d97706" />',
      )
      const [bar] = chart.series()

      expect(bar.color()).toBe('#d97706')
      expect(bar.legendIcon).toBe('square')
      expect(bar.displayName()).toBe('Solar')
    })
  })
})
