import { LOCALE_ID, PLATFORM_ID, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'

import {
  type RenderedChart,
  chartElementOf,
  measureTenEach,
  nextFrame,
  numbersOf,
  pointAt,
  renderChart,
  styleOf,
  translation,
} from '../../../spec-helpers/chart'

// The axis's line, and each of its ticks with its label.
function axisOf(svg: SVGSVGElement): {
  line: Element | null
  ticks: Array<{ x: number; y: number; label: string | undefined }>
} {
  const axis = svg.querySelector('g.mira-x-axis')

  return {
    line: axis?.querySelector(':scope > line') ?? null,
    ticks: Array.from(axis?.querySelectorAll(':scope > g') ?? [], (tick) => ({
      ...translation(tick),
      label: tick.querySelector('text')?.textContent?.trim(),
    })),
  }
}

describe('MiraXAxis', () => {
  // The label of each tick the axis draws, in their order.
  const labelsOf = (svg: SVGSVGElement): Array<string | undefined> =>
    axisOf(svg).ticks.map(({ label }) => label)

  const day = [
    { hour: '06', solar: 3 },
    { hour: '12', solar: 87 },
    { hour: '18', solar: 40 },
  ]

  // Renders `axis` in a 400 by 200 line chart of `data`, in a div with
  // `style`, for what the chart inherits, such as its colors.
  function render(
    axis = '<mira-x-axis dataKey="hour" />',
    data: object[] = day,
    style = '',
  ): Promise<RenderedChart> {
    return renderChart(
      `
        <div [style]="style">
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            ${axis}
            <mira-line dataKey="solar" />
          </mira-line-chart>
        </div>
      `,
      { data, style },
    )
  }

  it('draws its line across the plot at zero: along its bottom for values above zero', async () => {
    const { chart, svg } = await render()
    const { left, top, width, height } = chart.plot()

    expect(chart.yScale()(0)).toBe(top + height)
    expect(numbersOf(axisOf(svg).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
      left,
      left + width,
      top + height,
      top + height,
    ])
  })

  it('draws its line across the plot at zero, where values below it fall from', async () => {
    const { chart, svg } = await render(undefined, [
      { hour: '06', solar: -35 },
      { hour: '12', solar: 87 },
    ])
    const zero = chart.yScale()(0)
    const { top, height } = chart.plot()

    expect(zero).toBeLessThan(top + height)
    expect(numbersOf(axisOf(svg).line, ['y1', 'y2'])).toEqual([zero, zero])
  })

  // A plot from 10 to 160 down the svg, and zero off it, down or up.
  for (const [ends, y] of [
    ['min="20" max="90"', 160],
    ['min="-90" max="-20"', 10],
  ] as const) {
    it(`draws its line along the edge of the plot nearest zero on a y axis with ${ends}`, async () => {
      const { svg } = await render(
        `<mira-x-axis dataKey="hour" /><mira-y-axis ${ends} />`,
      )

      expect(numbersOf(axisOf(svg).line, ['y1', 'y2'])).toEqual([y, y])
    })
  }

  // The line's y, beside the zeros of both sides. What's measured: the pressure
  // in hPa, far from zero, and the temperature in °C, on either side of it.
  async function lineOn(
    axes: string,
    lines: string,
  ): Promise<{ y: number; left: number; right: number }> {
    const { chart, svg } = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-x-axis />
          ${axes}
          ${lines}
        </mira-line-chart>
      `,
      {
        data: [
          { pressure: 1012, temperature: 12, share: 20 },
          { pressure: 998, temperature: -6, share: 80 },
        ],
      },
    )
    const [y] = numbersOf(axisOf(svg).line, ['y1'])

    return { y, left: chart.yScale()(0), right: chart.rightYScale()(0) }
  }

  const temperature = '<mira-line dataKey="temperature" yAxis="right" />'

  it('draws its line at the zero of the right side where the left one has none on it', async () => {
    const { y, right } = await lineOn(
      '<mira-y-axis min="980" max="1030" />',
      `<mira-line dataKey="pressure" />${temperature}`,
    )

    // On the plot, from 10 to 160 down the svg.
    expect(right).toBeLessThan(160)
    expect(y).toBe(right)
  })

  it('draws its line at the zero of the side that has the series, beside an axis with ends and none', async () => {
    const { y, left, right } = await lineOn(
      '<mira-y-axis min="0" max="50" /><mira-y-axis position="right" />',
      temperature,
    )

    expect(left).not.toBe(right)
    expect(y).toBe(right)
  })

  it('keeps its line by the side that has the series where zero is on the other axis alone', async () => {
    const { y, right } = await lineOn(
      '<mira-y-axis min="980" max="1030" /><mira-y-axis position="right" min="-10" max="10" />',
      '<mira-line dataKey="pressure" />',
    )

    expect(right).toBeLessThan(160)
    // Along the bottom of the plot, the edge nearest to it.
    expect(y).toBe(160)
  })

  it('draws its line along the edge nearest to zero of the only side that has series, with none on it', async () => {
    const { y, left } = await lineOn(
      '<mira-y-axis min="-50" max="50" /><mira-y-axis position="right" min="980" max="1030" />',
      '<mira-line dataKey="pressure" yAxis="right" />',
    )

    expect(left).toBeLessThan(160)
    expect(y).toBe(160)
  })

  it('draws its line at the zero of the left side where the two can not be at one height', async () => {
    const { y, left, right } = await lineOn(
      '<mira-y-axis min="0" max="100" />',
      `<mira-line dataKey="share" />${temperature}`,
    )

    expect(left).not.toBe(right)
    expect(y).toBe(left)
  })

  it('marks each datum with a tick and its label, under the plot', async () => {
    const { chart, svg } = await render()
    const { top, height } = chart.plot()

    expect(axisOf(svg).ticks).toEqual(
      chart.positions().map((x, index) => ({
        x: x!,
        y: top + height,
        label: day[index].hour,
      })),
    )
  })

  it('keeps its ticks and labels under the plot, clear of values below zero', async () => {
    const { chart, svg } = await render(undefined, [
      { hour: '06', solar: -35 },
      { hour: '12', solar: 87 },
    ])
    const { top, height } = chart.plot()

    expect(axisOf(svg).ticks.map(({ y }) => y)).toEqual([
      top + height,
      top + height,
    ])
  })

  // Intl's format throws on an invalid date, which would leave no chart at all.
  it('writes categories as tickFormat writes them, dates too, and none or an invalid date as nothing', async () => {
    const { svg } = await renderChart(
      `
        <mira-bar-chart [data]="data" [width]="400" [height]="200">
          <mira-x-axis dataKey="date" [tickFormat]="dayOf" />
        </mira-bar-chart>
      `,
      {
        data: [
          { date: new Date(2026, 0, 5) },
          {},
          { date: new Date('soon') },
          { date: new Date(2026, 1, 9) },
        ],
        dayOf: new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
          .format,
      },
    )

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      'Jan 5',
      '',
      '',
      'Feb 9',
    ])
  })

  it('writes categories as they are without a tickFormat, whatever the labelFormat of the data', async () => {
    const { svg } = await renderChart(
      `
        <mira-line-chart [data]="day" [width]="400" [height]="200">
          <mira-x-axis dataKey="hour" [labelFormat]="hourOf" />
        </mira-line-chart>
      `,
      { day, hourOf: (hour: string) => `${hour}:00` },
    )

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      '06',
      '12',
      '18',
    ])
  })

  it('labels its ticks with indexes without a dataKey', async () => {
    const { svg } = await render('<mira-x-axis />')

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual(['0', '1', '2'])
  })

  it('writes the indexes as tickFormat writes them without a dataKey', async () => {
    const { svg } = await renderChart(
      `
        <mira-line-chart [data]="day" [width]="400" [height]="200">
          <mira-x-axis [tickFormat]="weekOf" />
        </mira-line-chart>
      `,
      { day, weekOf: (index: number) => `week ${index + 1}` },
    )

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      'week 1',
      'week 2',
      'week 3',
    ])
  })

  it('keeps each tick with its datum, as the chart changes size, and as labels change or repeat', async () => {
    const warn = spyOn(console, 'warn')
    const data = signal<object[]>(day)
    const width = signal(400)
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="data()" [width]="width()" [height]="200">
          <mira-x-axis dataKey="hour" />
          <mira-line dataKey="solar" />
        </mira-line-chart>
      `,
      { data, width },
    )
    const ticks = (): Element[] =>
      Array.from(rendered.svg.querySelectorAll('g.mira-x-axis > g'))
    // The very elements, in order: toEqual would compare their markup.
    const same = (actual: Element[], expected: Element[]): boolean =>
      actual.length === expected.length &&
      actual.every((element, index) => element === expected[index])
    const [first, second, third] = ticks()

    width.set(300)
    await rendered.fixture.whenStable()

    expect(same(ticks(), [first, second, third]))
      .withContext('a chart that changes size')
      .toBeTrue()

    data.set([
      { hour: '06', solar: 3 },
      { hour: '06', solar: 87 },
      { hour: '18', solar: 40 },
      { hour: '24', solar: 10 },
    ])
    await rendered.fixture.whenStable()

    const fourth = ticks()[3]

    expect(axisOf(rendered.svg).ticks.map(({ label }) => label)).toEqual([
      '06',
      '06',
      '18',
      '24',
    ])
    expect(same(ticks(), [first, second, third, fourth]))
      .withContext('labels that change or repeat, and a datum that comes along')
      .toBeTrue()
    expect(warn).not.toHaveBeenCalled()
  })

  describe('where its labels would run into each other', () => {
    // December, a datum a day, '1' to '31': in the line chart `render` draws,
    // a plot 370px across, a day every 12.33px.
    const december = Array.from({ length: 31 }, (_, index) => ({
      day: String(index + 1),
      solar: 12,
    }))

    it('keeps every second, third… label from the first, as many as have room, each with its tick', async () => {
      measureTenEach()

      // Labels 10 or 20px wide, and 6px between them: every third datum has
      // room, 37px apart, as from 11 on, every second would need 26.
      const { chart, svg } = await render(
        '<mira-x-axis dataKey="day" />',
        december,
      )
      const positions = chart.positions()

      expect(axisOf(svg).ticks.map(({ x, label }) => ({ x, label }))).toEqual(
        Array.from({ length: 11 }, (_, index) => ({
          x: positions[index * 3]!,
          label: String(index * 3 + 1),
        })),
      )
    })

    it('keeps as many labels of bands as have room', async () => {
      measureTenEach()

      // Bands 15.42px wide, labels 50px wide and 6px between them: every
      // fourth has room, 61.67px apart, as every third would be 46.25.
      const { svg } = await renderChart(
        `
          <mira-bar-chart [data]="hours" [width]="400" [height]="200">
            <mira-x-axis dataKey="hour" />
            <mira-bar dataKey="usage" />
          </mira-bar-chart>
        `,
        {
          hours: Array.from({ length: 24 }, (_, hour) => ({
            hour: `${String(hour).padStart(2, '0')}:00`,
            usage: 1,
          })),
        },
      )

      expect(labelsOf(svg)).toEqual([
        '00:00',
        '04:00',
        '08:00',
        '12:00',
        '16:00',
        '20:00',
      ])
    })

    it('keeps every second, third… of the labels its tickFormat writes, and the ticks of those alone', async () => {
      measureTenEach()

      // A label on the odd hours alone, 50px wide, two bands of 15.42px
      // apart: every second of them has room, 61.67px apart.
      const { chart, svg } = await renderChart(
        `
          <mira-bar-chart [data]="hours" [width]="400" [height]="200">
            <mira-x-axis dataKey="hour" [tickFormat]="oddHours" />
            <mira-bar dataKey="usage" />
          </mira-bar-chart>
        `,
        {
          hours: Array.from({ length: 24 }, (_, hour) => ({ hour, usage: 1 })),
          oddHours: (hour: number) =>
            hour % 2 === 1 ? `${String(hour).padStart(2, '0')}:00` : '',
        },
      )

      expect(labelsOf(svg)).toEqual([
        '01:00',
        '05:00',
        '09:00',
        '13:00',
        '17:00',
        '21:00',
      ])
      expect(chart.xScale().ticks.map(({ value }) => value)).toEqual([
        1, 5, 9, 13, 17, 21,
      ])
    })

    it('measures its labels as its tickFormat writes them', async () => {
      measureTenEach()

      // 'Dec 1' to 'Dec 31', 50 and 60px wide: every sixth has room, 74px
      // apart, as from 'Dec 11' on, every fifth would need 66.
      const { svg } = await renderChart(
        `
          <mira-line-chart [data]="december" [width]="400" [height]="200">
            <mira-x-axis dataKey="day" [tickFormat]="decemberOf" />
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { december, decemberOf: (day: string) => `Dec ${day}` },
      )

      expect(labelsOf(svg)).toEqual([
        'Dec 1',
        'Dec 7',
        'Dec 13',
        'Dec 19',
        'Dec 25',
        'Dec 31',
      ])
    })

    it('labels every datum again as the chart widens, keeping the ticks it had', async () => {
      measureTenEach()

      const width = signal(400)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="december" [width]="width()" [height]="200">
            <mira-x-axis dataKey="day" />
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { december, width },
      )
      const ticks = (): Element[] =>
        Array.from(rendered.svg.querySelectorAll('g.mira-x-axis > g'))
      const fourth = ticks()[1]

      // A day every 32.33px: room for each.
      width.set(1000)
      await rendered.fixture.whenStable()

      expect(labelsOf(rendered.svg)).toEqual(december.map(({ day }) => day))
      expect(ticks()[3]).withContext('the tick of the 4th').toBe(fourth)
    })

    it('leaves every datum its place, its label and the pointer, with its tick or without', async () => {
      measureTenEach()

      const rendered = await render('<mira-x-axis dataKey="day" />', december)
      const { chart } = rendered

      await pointAt(rendered, chart.positions()[1]!, 100)

      expect(chart.xScale().ticks.length).toBe(11)
      expect(chart.positions().length).toBe(31)
      expect(chart.labels()).toEqual(december.map(({ day }) => day))
      expect(chart.activeIndex()).toBe(1)
    })

    it('keeps as many labels as have room by their characters on the server', async () => {
      TestBed.configureTestingModule({
        providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
      })

      // 7.2px a character at 12px: every second has room, 24.67px apart,
      // where 20.4 at most is needed.
      const { svg } = await render('<mira-x-axis dataKey="day" />', december)

      expect(labelsOf(svg)).toEqual(
        december.filter((_, index) => index % 2 === 0).map(({ day }) => day),
      )
    })

    // The room between each label the axis draws and the next, in px.
    function gapsOf(svg: SVGSVGElement): number[] {
      const boxes = Array.from(
        svg.querySelectorAll('g.mira-x-axis text'),
        (text) => text.getBoundingClientRect(),
      )

      return boxes.slice(1).map((box, index) => box.left - boxes[index].right)
    }

    // A canvas and the svg lay a text out within a px of each other.
    const LEAST_GAP = 5

    it("leaves room between the labels it keeps, measured in the page's font", async () => {
      const { svg } = await render('<mira-x-axis dataKey="day" />', december)
      const gaps = gapsOf(svg)

      expect(gaps.length).toBeLessThan(30)
      expect(Math.min(...gaps)).toBeGreaterThan(LEAST_GAP)
    })

    it('measures its labels as a rule of the page for text draws them', async () => {
      const rule = document.createElement('style')

      rule.textContent = '.mira-spec-spaced text { letter-spacing: 4px }'
      document.head.append(rule)

      try {
        const { svg } = await renderChart(
          `
            <div class="mira-spec-spaced">
              <mira-line-chart [data]="december" [width]="400" [height]="200">
                <mira-x-axis dataKey="day" />
                <mira-line dataKey="solar" />
              </mira-line-chart>
            </div>
          `,
          { december },
        )
        const text = svg.querySelector('g.mira-x-axis text')!

        expect(getComputedStyle(text).letterSpacing)
          .withContext('the rule draws the labels')
          .toBe('4px')

        expect(Math.min(...gapsOf(svg))).toBeGreaterThan(LEAST_GAP)
      } finally {
        rule.remove()
      }
    })

    it('measures its labels in capitals where a rule of the page writes them so', async () => {
      const rule = document.createElement('style')

      rule.textContent =
        '.mira-spec-capitals text { text-transform: uppercase }'
      document.head.append(rule)

      try {
        const months = [
          'january',
          'february',
          'march',
          'april',
          'may',
          'june',
          'july',
          'august',
          'september',
          'october',
          'november',
          'december',
        ].map((month) => ({ month, solar: 12 }))
        const { svg } = await renderChart(
          `
            <div class="mira-spec-capitals">
              <mira-line-chart [data]="months" [width]="400" [height]="200">
                <mira-x-axis dataKey="month" />
                <mira-line dataKey="solar" />
              </mira-line-chart>
            </div>
          `,
          { months },
        )

        expect(svg.querySelector('g.mira-x-axis text')!.textContent!.trim())
          .withContext('the rule leaves the text as it is')
          .toBe('january')
        expect(Math.min(...gapsOf(svg))).toBeGreaterThan(LEAST_GAP)
      } finally {
        rule.remove()
      }
    })

    it('measures its labels again as the page restyles them', async () => {
      const spacing = signal('normal')
      const rendered = await renderChart(
        `
          <div [style.letter-spacing]="spacing()">
            <mira-line-chart [data]="december" [width]="400" [height]="200">
              <mira-x-axis dataKey="day" />
              <mira-line dataKey="solar" />
            </mira-line-chart>
          </div>
        `,
        { december, spacing },
      )

      spacing.set('4px')
      await nextFrame(rendered)
      await nextFrame(rendered)

      expect(Math.min(...gapsOf(rendered.svg))).toBeGreaterThan(LEAST_GAP)
    })
  })

  describe('with numbers', () => {
    // A plot from 10 to 380 across, from 3 to 47 along x.
    const readings = [
      { day: 3, solar: 2 },
      { day: 20, solar: 4 },
      { day: 47, solar: 3 },
    ]

    describe('where its labels would run into each other', () => {
      it('asks for fewer round values, one at a time, until their labels have room', async () => {
        measureTenEach()

        // From 0 to 3,500 by 500, 52.86px apart: '1,000' and '1,500' need 56.
        // 4 asked for take steps of 1,000.
        const { chart, svg } = await render(
          '<mira-x-axis type="number" dataKey="day" />',
          [{ day: 0 }, { day: 3500 }],
        )

        expect(labelsOf(svg)).toEqual(['0', '1,000', '2,000', '3,000'])
        expect(chart.xScale().domain).toEqual([0, 3500])
      })

      it('keeps 2 round values asked for at the fewest, even where they run into each other', async () => {
        measureTenEach()

        // A plot 50px across.
        const { svg } = await renderChart(
          `
            <mira-line-chart [data]="data" [width]="80" [height]="200">
              <mira-x-axis type="number" dataKey="day" />
            </mira-line-chart>
          `,
          { data: [{ day: 0 }, { day: 3500 }] },
        )

        expect(labelsOf(svg)).toEqual(['0', '2,000'])
      })

      it('measures the labels of its values as its tickFormat writes them', async () => {
        measureTenEach()

        // From 0 to 35 by 5: as numbers they have room, but '30 kWh' and
        // '35 kWh' need 66. 4 asked for take steps of 10.
        const { svg } = await renderChart(
          `
            <mira-line-chart [data]="data" [width]="400" [height]="200">
              <mira-x-axis type="number" dataKey="day" [tickFormat]="kwh" />
            </mira-line-chart>
          `,
          {
            data: [{ day: 0 }, { day: 35 }],
            kwh: (value: number) => `${value} kWh`,
          },
        )

        expect(labelsOf(svg)).toEqual(['0 kWh', '10 kWh', '20 kWh', '30 kWh'])
      })

      // 2026, from its first day to its last, with a tick on the first of
      // each month, 'Jan' to 'Dec', 30px wide: 31 days are 31.5px.
      const year = [
        { time: Date.UTC(2026, 0, 1) },
        { time: Date.UTC(2026, 11, 31) },
      ]
      const months = Array.from({ length: 12 }, (_, month) =>
        Date.UTC(2026, month, 1),
      )
      const monthOf = new Intl.DateTimeFormat('en', {
        month: 'short',
        timeZone: 'UTC',
      }).format

      it('leaves out every second, third… of the ticks it is given, from the lowest, as many as it takes', async () => {
        measureTenEach()

        const { svg } = await renderChart(
          `
            <mira-line-chart [data]="year" [width]="400" [height]="200">
              <mira-x-axis type="number" dataKey="time" [ticks]="months" [tickFormat]="monthOf" />
            </mira-line-chart>
          `,
          { year, months, monthOf },
        )

        expect(labelsOf(svg)).toEqual([
          'Jan',
          'Mar',
          'May',
          'Jul',
          'Sep',
          'Nov',
        ])
      })

      it('leaves room between the labels of the ticks it is given', async () => {
        measureTenEach()

        // From 100 to 210 by 10, 33.64px apart: 30px labels side by side, but
        // with no room between them.
        const { svg } = await renderChart(
          `
            <mira-line-chart [data]="data" [width]="400" [height]="200">
              <mira-x-axis type="number" dataKey="day" [ticks]="ticks" />
            </mira-line-chart>
          `,
          {
            data: [{ day: 100 }, { day: 210 }],
            ticks: Array.from({ length: 12 }, (_, index) => 100 + index * 10),
          },
        )

        expect(labelsOf(svg)).toEqual([
          '100',
          '120',
          '140',
          '160',
          '180',
          '200',
        ])
      })

      it('takes the ticks it is given in order along the axis with an invalid date among them, which is no tick', async () => {
        measureTenEach()

        const [first, ...rest] = [...months].reverse()
        const { svg } = await renderChart(
          `
            <mira-line-chart [data]="year" [width]="400" [height]="200">
              <mira-x-axis type="number" dataKey="time" [ticks]="ticks" [tickFormat]="monthOf" />
            </mira-line-chart>
          `,
          { year, ticks: [first, new Date('soon'), ...rest], monthOf },
        )

        expect(labelsOf(svg)).toEqual([
          'Jan',
          'Mar',
          'May',
          'Jul',
          'Sep',
          'Nov',
        ])
      })

      it('takes the ticks it is given in order along the axis, whichever way round they come', async () => {
        measureTenEach()

        const { svg } = await renderChart(
          `
            <mira-line-chart [data]="year" [width]="400" [height]="200">
              <mira-x-axis type="number" dataKey="time" [ticks]="months" [tickFormat]="monthOf" />
            </mira-line-chart>
          `,
          { year, months: [...months].reverse(), monthOf },
        )

        expect(labelsOf(svg)).toEqual([
          'Jan',
          'Mar',
          'May',
          'Jul',
          'Sep',
          'Nov',
        ])
      })
    })

    it('marks round values within the data with a tick, read as numbers', async () => {
      const { chart, svg } = await render(
        '<mira-x-axis type="number" dataKey="day" />',
        readings,
      )
      const x = chart.xScale()

      expect(axisOf(svg).ticks.map(({ x, label }) => ({ x, label }))).toEqual(
        [10, 20, 30, 40].map((value) => ({
          x: x(value),
          label: String(value),
        })),
      )
    })

    it('reads its values in the locale, with the decimals their step has', async () => {
      const { svg } = await render(
        '<mira-x-axis type="number" dataKey="day" [ticks]="[2500, 5000, 7500]" />',
        [{ day: 0 }, { day: 10_000 }],
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '2,500',
        '5,000',
        '7,500',
      ])
    })

    it('runs between its min and its max, as attributes too, whichever way round they come', async () => {
      const { chart, svg } = await render(
        '<mira-x-axis type="number" dataKey="day" min="100" max="0" />',
        readings,
      )

      expect(chart.xScale().domain).toEqual([0, 100])
      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '0',
        '20',
        '40',
        '60',
        '80',
        '100',
      ])
    })

    it('takes a min and a max that are no numbers or dates as none', async () => {
      const { chart } = await render(
        '<mira-x-axis type="number" dataKey="day" min="Monday" max="" />',
        [{ day: 3 }, { day: 7 }],
      )

      expect(chart.xScale().domain).toEqual([3, 7])
    })

    it('writes its values as tickFormat writes them', async () => {
      const { svg } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-x-axis type="number" dataKey="day" [tickFormat]="dayOf" />
          </mira-line-chart>
        `,
        { data: readings, dayOf: (value: number) => `day ${value}` },
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        'day 10',
        'day 20',
        'day 30',
        'day 40',
      ])
    })

    // A format of times would fail on the dates themselves.
    it('gives its formats the time of a date, in ms', async () => {
      const january = new Date(2026, 0, 5)
      const { chart, svg } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-x-axis
              type="number"
              dataKey="date"
              [ticks]="[january]"
              [tickFormat]="timeOf"
            />
          </mira-line-chart>
        `,
        {
          january,
          data: [{ date: january }],
          timeOf: (time: number) => time.toFixed(0),
        },
      )
      const time = String(january.getTime())

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([time])
      expect(chart.labels()).toEqual([time])
    })

    it('labels its ticks with tickFormat, whatever the labelFormat of the data', async () => {
      const { svg } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-x-axis
              type="number"
              dataKey="day"
              [tickFormat]="dayOf"
              [labelFormat]="hourOf"
            />
          </mira-line-chart>
        `,
        {
          data: readings,
          dayOf: (value: number) => `day ${value}`,
          hourOf: (value: number) => `hour ${value * 24}`,
        },
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        'day 10',
        'day 20',
        'day 30',
        'day 40',
      ])
    })

    it('reads the ticks it is given with the decimals they have', async () => {
      const { svg } = await render(
        '<mira-x-axis type="number" dataKey="day" [ticks]="[0, 2.5, 5, 7.5, 10]" />',
        [{ day: 0 }, { day: 10 }],
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '0',
        '2.5',
        '5',
        '7.5',
        '10',
      ])
    })

    it('reads ticks of small values with the decimals they have', async () => {
      const { svg } = await render(
        '<mira-x-axis type="number" dataKey="day" [ticks]="[0, 0.0005, 0.001]" />',
        [{ day: 0 }, { day: 0.001 }],
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '0',
        '0.0005',
        '0.001',
      ])
    })

    it('reads ticks with more decimals than a value gets, as they have them', async () => {
      const { svg } = await render(
        '<mira-x-axis type="number" dataKey="day" [ticks]="[1, 1.0005, 1.001]" />',
        [{ day: 1 }, { day: 1.001 }],
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '1',
        '1.0005',
        '1.001',
      ])
    })

    it("reads its ticks and the data's labels in the app's locale", async () => {
      TestBed.configureTestingModule({
        providers: [{ provide: LOCALE_ID, useValue: 'de' }],
      })

      const { chart, svg } = await render(
        '<mira-x-axis type="number" dataKey="day" [ticks]="[0, 2500, 5000]" />',
        [{ day: 1234.5 }, { day: 5000 }],
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '2.500',
        '5.000',
      ])
      expect(chart.labels()).toEqual(['1.234,5', '5.000'])
    })

    it('reads the tick of a single value with its decimals', async () => {
      const { svg } = await render(
        '<mira-x-axis type="number" dataKey="day" />',
        [{ day: 0.5 }],
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual(['0.5'])
    })

    it('marks a value given twice once, without a warning', async () => {
      const warn = spyOn(console, 'warn')
      const { svg } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-cartesian-grid />
            <mira-x-axis type="number" dataKey="day" [ticks]="ticks" />
          </mira-line-chart>
        `,
        { data: [{ day: 0 }, { day: 10 }], ticks: [0, 5, new Date(5), 10] },
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '0',
        '5',
        '10',
      ])
      expect(warn).not.toHaveBeenCalled()
    })

    it('takes about 5 ticks by default', async () => {
      const { svg } = await render(
        '<mira-x-axis type="number" dataKey="day" />',
        [{ day: 0 }, { day: 7 }],
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '0',
        '1',
        '2',
        '3',
        '4',
        '5',
        '6',
        '7',
      ])
    })

    it('takes about as many ticks as tickCount asks for', async () => {
      const { svg } = await render(
        '<mira-x-axis type="number" dataKey="day" tickCount="2" />',
        readings,
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual(['20', '40'])
    })

    it('marks the values it is given, numbers or dates, within the data', async () => {
      const { chart, svg } = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-x-axis type="number" dataKey="day" [ticks]="ticks" />
          </mira-line-chart>
        `,
        { data: readings, ticks: [0, 5, new Date(10), 46, 50] },
      )

      expect(chart.xScale().ticks.map(({ value }) => value)).toEqual([
        5, 10, 46,
      ])
      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '5',
        '10',
        '46',
      ])
    })

    it('keeps each tick with its value as the data change', async () => {
      const data = signal<object[]>(readings)
      const { fixture, svg } = await renderChart(
        `
          <mira-line-chart [data]="data()" [width]="400" [height]="200">
            <mira-x-axis type="number" dataKey="day" />
          </mira-line-chart>
        `,
        { data },
      )
      const tickLabelled = (label: string): Element | undefined =>
        Array.from(svg.querySelectorAll('g.mira-x-axis > g')).find(
          (tick) => tick.querySelector('text')?.textContent?.trim() === label,
        )
      const twenty = tickLabelled('20')

      // From 10, 20, 30 and 40 to 0, 10, 20, 30 and 40: 20 is third now.
      data.set([{ day: -7 }, { day: 47 }])
      await fixture.whenStable()

      expect(twenty).toBeDefined()
      expect(tickLabelled('20')).toBe(twenty)
    })
  })

  it('draws each tick 6px down, with its label centered under it', async () => {
    const { svg } = await render()
    const tick = svg.querySelector('g.mira-x-axis > g')

    expect(tick?.querySelector('line')?.getAttribute('y2')).toBe('6')
    expect(tick?.querySelector('text')?.getAttribute('text-anchor')).toBe(
      'middle',
    )
    expect(Number(tick?.querySelector('text')?.getAttribute('y'))).toBe(9)
    // Down by the height of a capital: the text hangs from y, under the tick.
    expect(tick?.querySelector('text')?.getAttribute('dy')).toBe('0.71em')
  })

  it('takes its height as an attribute too', async () => {
    const { chart } = await render('<mira-x-axis dataKey="hour" height="20" />')

    expect(chart.plot().height).toBe(160)
  })

  it('draws in --mira-axis-color, and writes 12px labels', async () => {
    const { svg } = await render(
      undefined,
      day,
      '--mira-axis-color: rgb(1, 2, 3)',
    )
    const line = styleOf(svg, 'g.mira-x-axis > line')
    const tick = styleOf(svg, 'g.mira-x-axis > g > line')
    const label = styleOf(svg, 'g.mira-x-axis text')

    expect([line.stroke, tick.stroke, label.fill]).toEqual([
      'rgb(1, 2, 3)',
      'rgb(1, 2, 3)',
      'rgb(1, 2, 3)',
    ])
    expect(label.fontSize).toBe('12px')
  })

  for (const [scheme, color] of [
    ['light', 'rgb(102, 102, 102)'],
    ['dark', 'rgb(153, 153, 153)'],
  ]) {
    it(`draws in ${color} without --mira-axis-color, on a ${scheme} page`, async () => {
      const { svg } = await render(undefined, day, `color-scheme: ${scheme}`)

      expect(styleOf(svg, 'g.mira-x-axis > line').stroke).toBe(color)
      expect(styleOf(svg, 'g.mira-x-axis text').fill).toBe(color)
    })
  }

  describe('in a horizontal bar chart', () => {
    const appliances = [
      { appliance: 'Heat pump', usage: 43 },
      { appliance: 'Car', usage: 87 },
      { appliance: 'Fridge', usage: 60 },
    ]

    // Renders `axis` in a 400 by 200 horizontal bar chart of `data`: a plot
    // from 10 to 380 across and from 10 to 160 down, over the x axis.
    function renderAcross(
      axis = '<mira-x-axis />',
      data: object[] = appliances,
    ): Promise<RenderedChart> {
      return renderChart(
        `
          <mira-bar-chart horizontal [data]="data" [width]="400" [height]="200">
            ${axis}
            <mira-bar dataKey="usage" />
          </mira-bar-chart>
        `,
        { data, kwh: (value: number) => `${value} kWh` },
      )
    }

    it('asks for fewer round values where their labels would run into each other, and ends the axis at the last of them', async () => {
      measureTenEach()

      // Up to 3,400, rounded out to 3,500 by 500, 52.86px apart: '1,000' and
      // '1,500' need 56. 4 asked for take steps of 1,000, up to 4,000.
      const { chart, svg } = await renderAcross(undefined, [
        { appliance: 'Heat pump', usage: 3400 },
        { appliance: 'Car', usage: 2600 },
      ])

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '0',
        '1,000',
        '2,000',
        '3,000',
        '4,000',
      ])
      expect(chart.xScale().domain).toEqual([0, 4000])
    })

    it('plays a move on as new values make its labels wider', async () => {
      const rows = signal([
        { appliance: 'Heat pump', usage: 3400 },
        { appliance: 'Car', usage: 2600 },
      ])
      const rendered = await renderChart(
        `
          <mira-bar-chart
            horizontal
            [data]="rows()"
            [width]="400"
            [height]="200"
            style="--mira-animation-duration: 1000ms"
          >
            <mira-x-axis />
            <mira-y-axis dataKey="appliance" />
            <mira-bar dataKey="usage" />
          </mira-bar-chart>
        `,
        { rows },
      )

      // Up to 35,000: the labels widen, and the axis measures them again
      // once the page has drawn them, a frame later.
      rows.set([
        { appliance: 'Heat pump', usage: 34000 },
        { appliance: 'Car', usage: 26000 },
      ])
      await rendered.fixture.whenStable()
      await nextFrame(rendered)
      await nextFrame(rendered)

      expect(chartElementOf(rendered).getAnimations().length).toBe(1)
      expect(rendered.chart.animationProgress()).toBeLessThan(1)
    })

    it('marks the values with round ticks from zero, read as numbers, under the plot', async () => {
      const { chart, svg } = await renderAcross()
      const x = chart.xScale()

      expect(axisOf(svg).ticks).toEqual(
        [0, 20, 40, 60, 80, 100].map((value) => ({
          x: x(value),
          y: 160,
          label: String(value),
        })),
      )
    })

    it('writes its values as tickFormat writes them', async () => {
      const { svg } = await renderAcross('<mira-x-axis [tickFormat]="kwh" />')

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '0 kWh',
        '20 kWh',
        '40 kWh',
        '60 kWh',
        '80 kWh',
        '100 kWh',
      ])
    })

    it('marks round values, whatever its type, its dataKey and the ticks it is given', async () => {
      const { svg } = await renderAcross(
        `
          <mira-x-axis
            type="number"
            dataKey="usage"
            [ticks]="[43, 87]"
            [labelFormat]="kwh"
          />
        `,
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '0',
        '20',
        '40',
        '60',
        '80',
        '100',
      ])
    })

    it('draws its line along the bottom of the plot, with values below zero too', async () => {
      const { chart, svg } = await renderAcross(undefined, [
        { appliance: 'Solar', usage: -35 },
        { appliance: 'Car', usage: 87 },
      ])
      const { left, width } = chart.plot()

      expect(numbersOf(axisOf(svg).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
        left,
        left + width,
        160,
        160,
      ])
    })
  })
})
