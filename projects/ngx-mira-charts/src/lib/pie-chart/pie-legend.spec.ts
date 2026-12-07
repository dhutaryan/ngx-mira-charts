import { signal } from '@angular/core'

import {
  clickOn,
  itemsOf,
  legendOf,
  nextFrame,
  renderPieChart,
} from '../../spec-helpers/chart'

// A home's energy over a year, in kWh, by what it went to, and the year
// before.
const uses = [
  { use: 'Heating', kwh: 2, lastYear: 3 },
  { use: 'Car', kwh: 1, lastYear: 1 },
  { use: 'Hot water', kwh: 1, lastYear: 2 },
]

// The theme's first colors on a light page, as the page paints them.
const PALETTE = ['rgb(37, 125, 224)', 'rgb(244, 114, 48)', 'rgb(0, 184, 148)']

// The colors of each pie's slices, pie by pie, as the page paints them.
function fillsOf(svg: SVGSVGElement): string[][] {
  return Array.from(svg.querySelectorAll('g.mira-pie'), (pie) =>
    Array.from(
      pie.querySelectorAll('path.mira-pie-slice'),
      (slice) => getComputedStyle(slice).fill,
    ),
  )
}

describe('MiraLegend in a pie chart', () => {
  it('lists each name once, in the order the names first come in the data, with a square in its color', async () => {
    const rendered = await renderPieChart(
      `
        <mira-pie-chart
          [data]="data"
          nameKey="use"
          colorKey="color"
          [width]="300"
          [height]="220"
        >
          <mira-pie dataKey="kwh" />
          <mira-legend />
        </mira-pie-chart>
      `,
      {
        data: [
          { use: 'Heating', kwh: 2 },
          { use: 'Car', kwh: 1, color: '#6b7280' },
          { use: 'Hot water', kwh: 1 },
          { use: 'Car', kwh: 1 },
        ],
      },
    )

    expect(itemsOf(legendOf(rendered))).toEqual([
      { name: 'Heating', icon: 'square', color: PALETTE[0], hidden: false },
      {
        name: 'Car',
        icon: 'square',
        color: 'rgb(107, 114, 128)',
        hidden: false,
      },
      { name: 'Hot water', icon: 'square', color: PALETTE[1], hidden: false },
    ])
  })

  it('lists the name of a datum with no slice too', async () => {
    const rendered = await renderPieChart(
      `
        <mira-pie-chart [data]="data" nameKey="use" [width]="300" [height]="220">
          <mira-pie dataKey="kwh" />
          <mira-legend />
        </mira-pie-chart>
      `,
      {
        data: [
          { use: 'Heating', kwh: 2 },
          { use: 'Car', kwh: null },
        ],
      },
    )

    expect(itemsOf(legendOf(rendered)).map((item) => item.name)).toEqual([
      'Heating',
      'Car',
    ])
  })

  it('hides a name in every pie on a click on its item, and shows it again', async () => {
    const rendered = await renderPieChart(
      `
        <mira-pie-chart [data]="uses" nameKey="use" [width]="300" [height]="220">
          <mira-pie dataKey="lastYear" outerRadius="50%" />
          <mira-pie dataKey="kwh" innerRadius="60%" />
          <mira-legend toggleable />
        </mira-pie-chart>
      `,
      { uses },
    )
    const car = legendOf(rendered).querySelectorAll('button')[1]

    expect(car.getAttribute('aria-pressed')).toBe('true')

    clickOn(car)
    await rendered.fixture.whenStable()

    expect(rendered.chart.hiddenNames()).toEqual(['Car'])
    expect(fillsOf(rendered.svg)).toEqual([
      [PALETTE[0], PALETTE[2]],
      [PALETTE[0], PALETTE[2]],
    ])
    expect(car.getAttribute('aria-pressed')).toBe('false')
    expect(itemsOf(legendOf(rendered))[1].hidden).toBeTrue()

    clickOn(car)
    await rendered.fixture.whenStable()

    expect(rendered.chart.hiddenNames()).toEqual([])
    expect(fillsOf(rendered.svg)).toEqual([PALETTE, PALETTE])
    expect(car.getAttribute('aria-pressed')).toBe('true')
  })

  it("hides the names in the app's state too, bound with [(hiddenNames)]", async () => {
    const hidden = signal<string[]>(['Heating'])
    const rendered = await renderPieChart(
      `
        <mira-pie-chart
          [data]="uses"
          nameKey="use"
          [(hiddenNames)]="hidden"
          [width]="300"
          [height]="220"
        >
          <mira-pie dataKey="kwh" />
          <mira-legend toggleable />
        </mira-pie-chart>
      `,
      { uses, hidden },
    )
    const [heating, car] = Array.from(
      legendOf(rendered).querySelectorAll('button'),
    )

    expect(heating.getAttribute('aria-pressed')).toBe('false')

    clickOn(car)
    await rendered.fixture.whenStable()

    expect(hidden()).toEqual(['Heating', 'Car'])

    clickOn(heating)
    await rendered.fixture.whenStable()

    expect(hidden()).toEqual(['Car'])

    hidden.set([])
    await nextFrame(rendered)

    expect(itemsOf(legendOf(rendered)).map((item) => item.hidden)).toEqual([
      false,
      false,
      false,
    ])
  })

  it('takes its room from the pies, which get smaller', async () => {
    const rendered = await renderPieChart(
      `
        <mira-pie-chart [data]="uses" nameKey="use" [width]="300" [height]="220">
          <mira-pie dataKey="kwh" />
          <mira-legend />
        </mira-pie-chart>
      `,
      { uses },
    )
    const room = legendOf(rendered).offsetHeight

    expect(room).toBeGreaterThan(0)
    expect(rendered.chart.plot()).toEqual({
      left: 10,
      top: 10,
      width: 280,
      height: 200 - room,
    })
    expect(rendered.chart.radius()).toBe((200 - room) / 2)
  })

  it('lists the names of the pie chart it names with for, out of it, and hides them there', async () => {
    const rendered = await renderPieChart(
      `
        <mira-legend [for]="chart" toggleable />
        <mira-pie-chart
          #chart
          [data]="uses"
          nameKey="use"
          [width]="300"
          [height]="220"
        >
          <mira-pie dataKey="kwh" />
        </mira-pie-chart>
      `,
      { uses },
    )
    const legend = legendOf(rendered)

    expect(itemsOf(legend).map((item) => item.name)).toEqual([
      'Heating',
      'Car',
      'Hot water',
    ])
    expect(rendered.chart.plot()).toEqual({
      left: 10,
      top: 10,
      width: 280,
      height: 200,
    })

    clickOn(legend.querySelectorAll('button')[1])
    await rendered.fixture.whenStable()

    expect(rendered.chart.hiddenNames()).toEqual(['Car'])
  })

  it('keeps each item, by its name, as the data change around it', async () => {
    const data = signal<readonly object[]>([
      { use: 'Heating', kwh: 1 },
      { use: 'Car', kwh: 1 },
    ])
    const rendered = await renderPieChart(
      `
        <mira-pie-chart [data]="data()" nameKey="use" [width]="300" [height]="220">
          <mira-pie dataKey="kwh" />
          <mira-legend />
        </mira-pie-chart>
      `,
      { data },
    )
    const [heating, car] = Array.from(legendOf(rendered).querySelectorAll('li'))

    data.set([
      { use: 'Car', kwh: 2 },
      { use: 'Heating', kwh: 1 },
    ])
    await nextFrame(rendered)

    const items = Array.from(legendOf(rendered).querySelectorAll('li'))

    expect(items.length).toBe(2)
    expect(items[0]).toBe(car)
    expect(items[1]).toBe(heating)
  })
})
