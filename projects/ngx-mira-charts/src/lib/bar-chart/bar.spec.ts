import { signal } from '@angular/core'

import {
  type RenderedChart,
  moveTo,
  nextFrame,
  renderChart,
} from '../../spec-helpers/chart'
import { pointsBetween } from '../core/utils/tween'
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

// The rects of each series, as elements.
function rectsIn(svg: SVGSVGElement): SVGRectElement[][] {
  return Array.from(svg.querySelectorAll('g.mira-bar'), (group) =>
    Array.from(group.querySelectorAll('rect')),
  )
}

// What a rect plays in CSS, its growing, while it's under way.
function growingOf(element: Element): Animation[] {
  return element.getAnimations()
}

// Where the page paints a rect, its growing included, in the svg's px.
function painted(
  rendered: RenderedChart,
  element: Element,
): { top: number; bottom: number; left: number; right: number } {
  const svg = rendered.svg.getBoundingClientRect()
  const box = element.getBoundingClientRect()

  return {
    top: box.top - svg.top,
    bottom: box.bottom - svg.top,
    left: box.left - svg.left,
    right: box.right - svg.left,
  }
}

// Every growing rect paused at `time`.
function pauseGrowing(rendered: RenderedChart, time: number): void {
  for (const animation of rectsIn(rendered.svg).flat().flatMap(growingOf)) {
    animation.pause()
    animation.currentTime = time
  }
}

// Every bar grown, which it has given up by the next frame.
async function grown(rendered: RenderedChart): Promise<void> {
  for (const element of rectsIn(rendered.svg).flat()) {
    growingOf(element).forEach((animation) => animation.finish())
  }

  await nextFrame(rendered)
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
    const bandwidth = (chart as MiraBarChart).bandwidth()
    const xs = chart.positions()

    return {
      start: (index) => xs[index]! - bandwidth / 2,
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

  it('draws on the right y scale with yAxis="right", and grows out of its zero there', async () => {
    // The balance reaches below zero on the left, which puts zero a third of
    // the way up on both sides.
    const rendered = await render(
      `
        <mira-bar dataKey="balance" />
        <mira-bar dataKey="price" yAxis="right" />
      `,
      [
        { balance: -150, price: 0.31 },
        { balance: 300, price: 0.24 },
      ],
    )
    const y = rendered.chart.rightYScale()
    const [, price] = bars(rendered.svg)
    const [, group] = Array.from(
      rendered.svg.querySelectorAll<SVGGElement>('g.mira-bar'),
    )

    expect(price).toEqual(
      [0.31, 0.24].map((value, index) => {
        const { x, width } = slotsAt(rendered, index, 2)[1]

        return rect(x, y(value), width, y(0) - y(value))
      }),
    )
    expect(group.style.getPropertyValue('--_mira-bar-baseline')).toBe(
      `${y(0)}px`,
    )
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

  describe('past the ends their axis is given', () => {
    // How far down the svg each bar starts, and how tall it is.
    function heights(svg: SVGSVGElement): Array<{ y: number; height: number }> {
      return bars(svg)[0].map(({ y, height }) => ({ y, height }))
    }

    // A plot from 10 to 190 down the svg: 4px for each 1 from 15 to 60.
    it('end at the edges of the plot', async () => {
      const { svg } = await render(`
        <mira-y-axis min="15" max="60" />
        <mira-bar dataKey="solar" />
      `)

      // 10 is below the axis' start, and 87 over its end.
      expect(heights(svg)).toEqual([
        { y: 190, height: 0 },
        { y: 50, height: 140 },
        { y: 10, height: 180 },
        { y: 90, height: 100 },
        { y: 170, height: 20 },
      ])
    })

    it('hang from the top of the plot where their axis ends below zero', async () => {
      const { svg } = await render(
        `
          <mira-y-axis min="-60" max="-15" />
          <mira-bar dataKey="solar" />
        `,
        [{ solar: -10 }, { solar: -50 }, { solar: -87 }],
      )

      expect(heights(svg)).toEqual([
        { y: 10, height: 0 },
        { y: 10, height: 140 },
        { y: 10, height: 180 },
      ])
    })

    it('end at the edges of the plot in a stack too, each on the one before it', async () => {
      const { svg } = await render(
        `
          <mira-y-axis min="15" max="60" />
          <mira-bar dataKey="solar" stackId="power" />
          <mira-bar dataKey="wind" stackId="power" />
        `,
        [
          { solar: 10, wind: 15 },
          { solar: 50, wind: 25 },
        ],
      )

      expect(bars(svg).map((series) => series.map(({ y }) => y))).toEqual([
        [190, 50],
        [150, 10],
      ])
      expect(
        bars(svg).map((series) => series.map(({ height }) => height)),
      ).toEqual([
        [0, 140],
        [40, 40],
      ])
    })

    it('grow from the edge of the plot nearest zero', async () => {
      const rendered = await renderChart(
        `
          <mira-bar-chart
            [data]="data"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-y-axis min="15" max="60" />
            <mira-bar dataKey="solar" />
          </mira-bar-chart>
        `,
        { data: [{ solar: 50 }] },
      )
      const [[bar]] = rectsIn(rendered.svg)

      pauseGrowing(rendered, 500)

      expect(painted(rendered, bar).bottom).toBeCloseTo(190, 3)
      expect(painted(rendered, bar).top).toBeCloseTo(190 - 140 / 2, 3)
    })

    // From the top of the plot, not from where 100 would be, past it.
    it('move from the edge as their values come back onto the plot', async () => {
      const rows = signal<object[]>([{ solar: 100 }])
      const rendered = await renderChart(
        `
          <mira-bar-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-y-axis min="15" max="60" />
            <mira-bar dataKey="solar" />
          </mira-bar-chart>
        `,
        { rows },
      )

      rows.set([{ solar: 40 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      // Half way from 10 to 90.
      expect(heights(rendered.svg)).toEqual([{ y: 50, height: 140 }])
    })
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

    it('takes a place on each side its stackId is on', async () => {
      const rendered = await render(`
        <mira-bar dataKey="solar" stackId="a" />
        <mira-bar dataKey="usage" stackId="a" yAxis="right" />
        <mira-bar dataKey="wind" stackId="a" yAxis="right" />
      `)
      const [solar, usage, wind] = bars(rendered.svg).map(slots)
      const place = (rank: number): Array<{ x: number; width: number }> =>
        year.map((_, index) => slotsAt(rendered, index, 2)[rank])

      expect(solar).toEqual(place(0))
      expect(usage).toEqual(place(1))
      expect(wind).toEqual(place(1))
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

  describe('as the chart moves them', () => {
    // solar, and usage beside it or in the stack `stack` with it, in a 400 by
    // 200 bar chart that moves them for a second.
    async function renderMoving(data: object[], stack = '') {
      const rows = signal<object[]>(data)
      const usageHidden = signal(false)
      const rendered = await renderChart(
        `
          <mira-bar-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-bar dataKey="solar" [stackId]="stack" />
            <mira-bar
              dataKey="usage"
              [stackId]="stack"
              [hidden]="usageHidden()"
            />
          </mira-bar-chart>
        `,
        { rows, usageHidden, stack },
      )

      return { ...rendered, rows, usageHidden }
    }

    type BarPoint = { x: number; y: number; base: number; width: number }

    // The rects of bars as points: their left edge, the y a value ends at,
    // the y it rests on, and their width.
    function pointsOf(series: Rect[], below = false): BarPoint[] {
      return series.map(({ x, y, width, height }) => ({
        x,
        y: below ? y + height : y,
        base: below ? y : y + height,
        width,
      }))
    }

    // The rects such points draw.
    function rectsOf(points: ReadonlyArray<BarPoint | null>): Rect[] {
      return points.flatMap((point) =>
        point === null
          ? []
          : rect(
              point.x,
              Math.min(point.y, point.base),
              point.width,
              Math.abs(point.y - point.base),
            ),
      )
    }

    it('move from where they were drawn to their new places', async () => {
      const rendered = await renderMoving([{ solar: 10 }, { solar: 50 }])
      const [from] = bars(rendered.svg)

      rendered.rows.set([{ solar: 40 }, { solar: 20 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 'end')

      const [to] = bars(rendered.svg)

      rendered.rows.set([{ solar: 10 }, { solar: 50 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 'end')
      rendered.rows.set([{ solar: 40 }, { solar: 20 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      expect(bars(rendered.svg)[0]).toEqual(
        rectsOf(pointsBetween(pointsOf(from), pointsOf(to), 0.5)),
      )
    })

    it('widen as the bars beside them are hidden, and move over', async () => {
      const rendered = await renderMoving([
        { solar: 10, usage: 30 },
        { solar: 50, usage: 20 },
      ])
      const [beside] = bars(rendered.svg)

      rendered.usageHidden.set(true)
      await rendered.fixture.whenStable()
      await moveTo(rendered, 'end')

      const [alone] = bars(rendered.svg)

      expect(alone[0].width).toBeGreaterThan(beside[0].width)

      rendered.usageHidden.set(false)
      await rendered.fixture.whenStable()
      await moveTo(rendered, 'end')
      rendered.usageHidden.set(true)
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      expect(bars(rendered.svg)[0]).toEqual(
        rectsOf(pointsBetween(pointsOf(beside), pointsOf(alone), 0.5)),
      )
    })

    it('rest on the bars before them in their stack all the way, as both move', async () => {
      const rendered = await renderMoving(
        [
          { solar: 10, usage: 10 },
          { solar: 20, usage: 10 },
        ],
        'power',
      )

      rendered.rows.set([
        { solar: 30, usage: 20 },
        { solar: 10, usage: 10 },
      ])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const [solar, usage] = bars(rendered.svg)

      // Each upper bar's foot is where the bar under it ends.
      expect(usage.map(({ y, height }) => round(y + height))).toEqual(
        solar.map(({ y }) => y),
      )
    })
  })

  describe('as they come into the chart', () => {
    // solar, and usage below zero in its first month, in a 400 by 200 bar
    // chart whose animations take a second.
    async function renderGrowing({ animated = true } = {}) {
      const rows = signal<object[]>([
        { solar: 10, usage: -5 },
        { solar: 30, usage: 20 },
      ])
      const usageHidden = signal(false)
      const isAnimated = signal(animated)
      const duration = signal('1000ms')
      const rendered = await renderChart(
        `
          <mira-bar-chart
            [data]="rows()"
            [width]="400"
            [height]="200"
            [animated]="animated()"
            [style.--mira-animation-duration]="duration()"
          >
            <mira-bar dataKey="solar" />
            <mira-bar dataKey="usage" [hidden]="usageHidden()" />
          </mira-bar-chart>
        `,
        { rows, usageHidden, animated: isAnimated, duration },
      )

      return {
        ...rendered,
        rows,
        usageHidden,
        animated: isAnimated,
        duration,
      }
    }

    it("grow from where they rest on the chart's first render, over --mira-animation-duration", async () => {
      const rendered = await renderGrowing()
      const [[bar]] = rectsIn(rendered.svg)
      const [growing] = growingOf(bar)

      expect(growing.effect?.getTiming().duration).toBe(1000)

      // Half its height at half the duration, up out of zero.
      pauseGrowing(rendered, 500)

      const zero = rendered.chart.yScale()(0)
      const height = Number(bar.getAttribute('height'))

      expect(getComputedStyle(bar).transform).toBe('matrix(1, 0, 0, 0.5, 0, 0)')
      expect(painted(rendered, bar).bottom).toBeCloseTo(zero, 3)
      expect(painted(rendered, bar).top).toBeCloseTo(zero - height / 2, 3)

      // Eased in and out: about an eighth of its height at a quarter.
      pauseGrowing(rendered, 250)

      expect(new DOMMatrix(getComputedStyle(bar).transform).d).toBeCloseTo(
        0.1292,
        3,
      )

      await grown(rendered)

      expect(getComputedStyle(bar).transform).toBe('none')
      expect(growingOf(bar)).toEqual([])
    })

    it('grow down out of zero for values below it', async () => {
      const rendered = await renderGrowing()
      const [, [below]] = rectsIn(rendered.svg)

      pauseGrowing(rendered, 500)

      const zero = rendered.chart.yScale()(0)
      const height = Number(below.getAttribute('height'))

      expect(painted(rendered, below).top).toBeCloseTo(zero, 3)
      expect(painted(rendered, below).bottom).toBeCloseTo(zero + height / 2, 3)
    })

    it('grow as one stack, each bar on the one before it', async () => {
      const rendered = await renderChart(
        `
          <mira-bar-chart
            [data]="data"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-bar dataKey="solar" stackId="power" />
            <mira-bar dataKey="wind" stackId="power" />
          </mira-bar-chart>
        `,
        { data: [{ solar: 10, wind: 20 }] },
      )
      const [[solar], [wind]] = rectsIn(rendered.svg)

      pauseGrowing(rendered, 250)

      expect(painted(rendered, wind).bottom).toBeCloseTo(
        painted(rendered, solar).top,
        3,
      )
    })

    it('keep growing, frame after frame, until they have grown', async () => {
      const rendered = await renderGrowing()

      await nextFrame(rendered)
      await nextFrame(rendered)

      expect(rectsIn(rendered.svg).flat().map(growingOf).flat().length).toBe(4)
    })

    it('grow no more as the duration grows after they have grown', async () => {
      const rendered = await renderGrowing()

      await grown(rendered)
      rendered.duration.set('3000ms')
      await nextFrame(rendered)

      expect(rectsIn(rendered.svg).flat().map(growingOf).flat()).toEqual([])
    })

    it('grow as a datum comes, the bars that were there staying grown', async () => {
      const rendered = await renderGrowing()

      await grown(rendered)
      rendered.rows.set([
        { solar: 10, usage: -5 },
        { solar: 30, usage: 20 },
        { solar: 15, usage: 25 },
      ])
      await rendered.fixture.whenStable()

      const [solar] = rectsIn(rendered.svg)

      expect(solar.map((element) => growingOf(element).length)).toEqual([
        0, 0, 1,
      ])
    })

    it('grow again as a datum comes back after it had gone', async () => {
      const rendered = await renderGrowing()

      await grown(rendered)
      rendered.rows.set([{ solar: 10, usage: -5 }])
      await rendered.fixture.whenStable()
      rendered.rows.set([
        { solar: 10, usage: -5 },
        { solar: 30, usage: 20 },
      ])
      await rendered.fixture.whenStable()

      const [solar] = rectsIn(rendered.svg)

      expect(solar.map((element) => growingOf(element).length)).toEqual([0, 1])
    })

    it('grow again as a value comes back at a datum', async () => {
      const rendered = await renderGrowing()

      await grown(rendered)
      rendered.rows.set([
        { solar: null, usage: -5 },
        { solar: 30, usage: 20 },
      ])
      await rendered.fixture.whenStable()
      rendered.rows.set([
        { solar: 10, usage: -5 },
        { solar: 30, usage: 20 },
      ])
      await rendered.fixture.whenStable()

      const [solar] = rectsIn(rendered.svg)

      expect(solar.map((element) => growingOf(element).length)).toEqual([1, 0])
    })

    it('grow again as the data comes back after it was cleared', async () => {
      const rendered = await renderGrowing()

      await grown(rendered)
      rendered.rows.set([])
      await rendered.fixture.whenStable()
      rendered.rows.set([
        { solar: 10, usage: -5 },
        { solar: 30, usage: 20 },
      ])
      await rendered.fixture.whenStable()

      expect(rectsIn(rendered.svg).flat().map(growingOf).flat().length).toBe(4)
    })

    it('grow again as their series is shown again', async () => {
      const rendered = await renderGrowing()

      await grown(rendered)
      rendered.usageHidden.set(true)
      await rendered.fixture.whenStable()
      rendered.usageHidden.set(false)
      await rendered.fixture.whenStable()

      const [solar, usage] = rectsIn(rendered.svg)

      expect(usage.map((element) => growingOf(element).length)).toEqual([1, 1])
      expect(solar.map((element) => growingOf(element).length)).toEqual([0, 0])
    })

    it("grow at once with the chart's animated off", async () => {
      const rendered = await renderGrowing({ animated: false })
      const bars = rectsIn(rendered.svg).flat()

      expect(bars.map(growingOf).flat()).toEqual([])

      // Their growing, which takes no time, has ended by the next frame.
      await nextFrame(rendered)

      expect(
        bars.filter((bar) => bar.classList.contains('mira-entering')),
      ).toEqual([])
    })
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

  describe('lying across, in a horizontal chart', () => {
    // Renders `content` in a 400 by 200 horizontal bar chart of `data`,
    // whose moves and growing take `duration`: a plot from 10 to 380 across
    // and from 10 to 190 down, a band 36px tall for each of the year's five
    // months.
    async function renderAcross(
      content: string,
      data: object[] = year,
      duration = '0s',
    ) {
      const rows = signal<object[]>(data)
      const horizontal = signal(true)
      const rendered = await renderChart(
        `
          <mira-bar-chart
            [horizontal]="horizontal()"
            [data]="rows()"
            [width]="400"
            [height]="200"
            [style.--mira-animation-duration]="duration"
          >
            ${content}
          </mira-bar-chart>
        `,
        { rows, horizontal, duration },
      )

      return { ...rendered, rows, horizontal }
    }

    // Where a datum's band starts down the plot, how tall the bands are, and
    // where the chart puts a value along x.
    function across({ chart }: RenderedChart): {
      top: (index: number) => number
      bandwidth: number
      x: (value: number) => number
    } {
      const bandwidth = (chart as MiraBarChart).bandwidth()
      const ys = chart.positions()

      return {
        top: (index) => ys[index]! - bandwidth / 2,
        bandwidth,
        x: chart.xScale(),
      }
    }

    it('draws a bar from zero across to each value, in the middle 80% of its band', async () => {
      const rendered = await renderAcross('<mira-bar dataKey="solar" />')
      const { top, bandwidth, x } = across(rendered)

      expect(bars(rendered.svg)).toEqual([
        year.map(({ solar }, index) =>
          rect(
            x(0),
            top(index) + 0.1 * bandwidth,
            x(solar) - x(0),
            0.8 * bandwidth,
          ),
        ),
      ])
    })

    // 370px across for 20 to 57: 10 for each 1.
    it('starts and ends its bars at the ends of the x axis', async () => {
      const { svg } = await renderAcross(`
        <mira-x-axis min="20" max="57" />
        <mira-bar dataKey="solar" />
      `)

      // 10 is below the axis' start, and 87 over its end.
      expect(bars(svg)[0].map(({ x, width }) => ({ x, width }))).toEqual([
        { x: 10, width: 0 },
        { x: 10, width: 300 },
        { x: 10, width: 370 },
        { x: 10, width: 200 },
        { x: 10, width: 0 },
      ])
    })

    it('draws a bar from zero to the left for a value below zero', async () => {
      const rendered = await renderAcross('<mira-bar dataKey="solar" />', [
        { solar: -30 },
        { solar: 60 },
      ])
      const { x } = across(rendered)
      const [[below, above]] = bars(rendered.svg)

      expect({ x: below.x, width: below.width }).toEqual({
        x: round(x(-30)),
        width: round(x(0) - x(-30)),
      })
      expect({ x: above.x, width: above.width }).toEqual({
        x: round(x(0)),
        width: round(x(60) - x(0)),
      })
    })

    it('shares the band with other bars, one under the other, the first at its top', async () => {
      const rendered = await renderAcross(`
        <mira-bar dataKey="solar" />
        <mira-bar dataKey="usage" />
      `)
      const { top, bandwidth } = across(rendered)
      const height = (0.8 * bandwidth - 4) / 2
      const [solar, usage] = bars(rendered.svg)

      expect(solar.map(({ y, height }) => ({ y, height }))).toEqual(
        year.map((_, index) => ({
          y: round(top(index) + 0.1 * bandwidth),
          height: round(height),
        })),
      )
      expect(usage.map(({ y }) => y)).toEqual(
        year.map((_, index) =>
          round(top(index) + 0.1 * bandwidth + height + 4),
        ),
      )
    })

    it('stacks from zero outward, each bar on the end of the one before it', async () => {
      const rendered = await renderAcross(`
        <mira-bar dataKey="solar" stackId="power" />
        <mira-bar dataKey="usage" stackId="power" />
      `)
      const { top, bandwidth, x } = across(rendered)
      const [, usage] = bars(rendered.svg)

      expect(usage).toEqual(
        year.map((row, index) =>
          rect(
            x(row.solar),
            top(index) + 0.1 * bandwidth,
            x(row.solar + row.usage) - x(row.solar),
            0.8 * bandwidth,
          ),
        ),
      )
    })

    it('grow across out of zero, to the right, and to the left for a value below it', async () => {
      const rendered = await renderAcross(
        `
          <mira-bar dataKey="solar" />
          <mira-bar dataKey="usage" />
        `,
        [
          { solar: 10, usage: -5 },
          { solar: 30, usage: 20 },
        ],
        '1000ms',
      )
      const [[bar], [below]] = rectsIn(rendered.svg)
      const zero = rendered.chart.xScale()(0)

      pauseGrowing(rendered, 500)

      const width = Number(bar.getAttribute('width'))
      const belowWidth = Number(below.getAttribute('width'))

      expect(getComputedStyle(bar).transform).toBe('matrix(0.5, 0, 0, 1, 0, 0)')
      expect(painted(rendered, bar).left).toBeCloseTo(zero, 3)
      expect(painted(rendered, bar).right).toBeCloseTo(zero + width / 2, 3)
      expect(painted(rendered, below).right).toBeCloseTo(zero, 3)
      expect(painted(rendered, below).left).toBeCloseTo(
        zero - belowWidth / 2,
        3,
      )
    })

    it('move across from where they were drawn to their new places', async () => {
      const rendered = await renderAcross(
        '<mira-bar dataKey="solar" />',
        [{ solar: 10 }, { solar: 50 }],
        '1000ms',
      )

      await grown(rendered)

      const [from] = bars(rendered.svg)

      rendered.rows.set([{ solar: 40 }, { solar: 20 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 'end')

      const [to] = bars(rendered.svg)

      rendered.rows.set([{ solar: 10 }, { solar: 50 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 'end')
      rendered.rows.set([{ solar: 40 }, { solar: 20 }])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      // Halfway at half the duration: down their bands as they were, from
      // zero halfway to their new ends.
      expect(bars(rendered.svg)[0]).toEqual(
        from.map((bar, index) =>
          rect(bar.x, bar.y, (bar.width + to[index].width) / 2, bar.height),
        ),
      )
    })

    it('lie across at once as the chart turns horizontal, and stand up again as it turns back, without growing again', async () => {
      const rendered = await renderAcross(
        '<mira-bar dataKey="solar" />',
        [{ solar: 10 }, { solar: 50 }],
        '1000ms',
      )

      await grown(rendered)

      const [lying] = bars(rendered.svg)
      const [elements] = rectsIn(rendered.svg)

      rendered.horizontal.set(false)
      await rendered.fixture.whenStable()

      const [standing] = bars(rendered.svg)

      expect(standing.map(({ width }) => width)).not.toEqual(
        lying.map(({ width }) => width),
      )
      expect(rendered.chart.animationProgress()).toBe(1)

      rendered.horizontal.set(true)
      await rendered.fixture.whenStable()

      expect(bars(rendered.svg)).toEqual([lying])

      const [kept] = rectsIn(rendered.svg)

      expect(kept.every((element, index) => element === elements[index])).toBe(
        true,
      )
      expect(kept.flatMap(growingOf)).toEqual([])
      expect(
        kept.filter((element) => element.classList.contains('mira-entering')),
      ).toEqual([])
    })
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
