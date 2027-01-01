import {
  LOCALE_ID,
  PLATFORM_ID,
  type WritableSignal,
  signal,
} from '@angular/core'
import { TestBed } from '@angular/core/testing'

import {
  type RenderedChart,
  chartElementOf,
  nextFrame,
  numbersOf,
  renderChart,
  styleOf,
  translation,
} from '../../../spec-helpers/chart'

// The line of the axis drawn `index`th, the first by default, and each of
// its ticks with its label.
function axisOf(
  svg: SVGSVGElement,
  index = 0,
): {
  line: Element | null
  ticks: Array<{ x: number; y: number; label: string | undefined }>
} {
  const axis = svg.querySelectorAll('g.mira-y-axis').item(index)

  return {
    line: axis?.querySelector(':scope > line') ?? null,
    ticks: Array.from(axis?.querySelectorAll(':scope > g') ?? [], (tick) => ({
      ...translation(tick),
      label: tick.querySelector('text')?.textContent?.trim(),
    })),
  }
}

describe('MiraYAxis', () => {
  const day = [{ solar: 3 }, { solar: 87 }, { solar: 40 }]

  // Renders `axis` in a 400 by 200 line chart of `data`, in a div with
  // `style`, for what the chart inherits, such as its colors.
  function render(
    axis = '<mira-y-axis />',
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

  function labels(data: object[]): Promise<Array<string | undefined>> {
    return render(undefined, data).then(({ svg }) =>
      axisOf(svg).ticks.map(({ label }) => label),
    )
  }

  it('draws its line down the left of the plot', async () => {
    const { chart, svg } = await render()
    const { left, top, height } = chart.plot()

    expect(numbersOf(axisOf(svg).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
      left,
      left,
      top,
      top + height,
    ])
  })

  it('marks each tick of the y scale with a tick and its value', async () => {
    const { chart, svg } = await render()

    expect(axisOf(svg).ticks).toEqual(
      chart.yScale().ticks.map(({ value, offset }) => ({
        x: chart.plot().left,
        y: offset,
        label: String(value),
      })),
    )
  })

  // Text in a page that runs right to left anchors its start on the right:
  // the labels would cross the line, into the plot.
  it('keeps its labels outside its line in a page that runs right to left', async () => {
    const { svg } = await render(
      '<mira-y-axis /><mira-y-axis position="right" />',
      day,
      'direction: rtl',
    )
    const [left, right] = Array.from(
      svg.querySelectorAll('g.mira-y-axis'),
      (axis) =>
        axis.querySelector<SVGTextElement>(':scope > g text')!.getBBox(),
    )

    // In the tick's own place, where the axis' line runs at 0.
    expect(left.x + left.width).toBeLessThanOrEqual(-6)
    expect(right.x).toBeGreaterThanOrEqual(6)
  })

  it('marks zero alone with values that are all zero', async () => {
    expect(await labels([{ solar: 0 }, { solar: 0 }])).toEqual(['0'])
  })

  it('shows only its line without data', async () => {
    const { chart, svg } = await render(undefined, [])
    const { left, top, height } = chart.plot()

    expect(numbersOf(axisOf(svg).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
      left,
      left,
      top,
      top + height,
    ])
    expect(axisOf(svg).ticks).toEqual([])
  })

  it('draws each tick 6px left, with its value right-aligned left of it', async () => {
    const { svg } = await render()
    const tick = svg.querySelector('g.mira-y-axis > g')

    expect(tick?.querySelector('line')?.getAttribute('x2')).toBe('-6')
    expect(tick?.querySelector('text')?.getAttribute('text-anchor')).toBe('end')
    expect(Number(tick?.querySelector('text')?.getAttribute('x'))).toBe(-9)
    // Down by about half the height of a capital: centered on the tick.
    expect(tick?.querySelector('text')?.getAttribute('dy')).toBe('0.32em')
  })

  describe('on the right', () => {
    // A home's usage of energy in kWh on the left, and the price of a kWh in
    // € on the right, unless `priceAxis` puts it on the left too.
    function renderBoth({
      right = '<mira-y-axis position="right" [tickFormat]="euros" />',
      priceAxis = 'right',
      priceHidden = false,
    } = {}): Promise<RenderedChart> {
      return renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-y-axis />
            ${right}
            <mira-line dataKey="usage" />
            <mira-line
              dataKey="price"
              [yAxis]="priceAxis"
              [hidden]="priceHidden"
            />
          </mira-line-chart>
        `,
        {
          data: [
            { usage: 410, price: 0.31 },
            { usage: 380, price: 0.24 },
          ],
          priceAxis,
          priceHidden,
          euros: (value: number) => `€${value.toFixed(2)}`,
        },
      )
    }

    it('draws its line down the right of the plot with position="right"', async () => {
      const { chart, svg } = await renderBoth()
      const { left, width, top, height } = chart.plot()

      expect(numbersOf(axisOf(svg, 1).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
        left + width,
        left + width,
        top,
        top + height,
      ])
    })

    it('marks each tick of the right y scale with a tick and its value, the left axis those of the left one', async () => {
      const { chart, svg } = await renderBoth()
      const { left, width } = chart.plot()

      expect(axisOf(svg, 0).ticks).toEqual(
        chart.yScale().ticks.map(({ value, offset }) => ({
          x: left,
          y: offset,
          label: String(value),
        })),
      )
      expect(axisOf(svg, 1).ticks).toEqual(
        chart.rightYScale().ticks.map(({ value, offset }) => ({
          x: left + width,
          y: offset,
          label: `€${value.toFixed(2)}`,
        })),
      )
    })

    it('draws each tick 6px right, with its value left-aligned right of it', async () => {
      const { svg } = await renderBoth()
      const tick = svg.querySelectorAll('g.mira-y-axis > g').item(0)
      const rightTick = svg
        .querySelectorAll('g.mira-y-axis')
        .item(1)
        .querySelector(':scope > g')

      // The left axis' ticks stay as they are.
      expect(tick.querySelector('line')?.getAttribute('x2')).toBe('-6')
      expect(rightTick?.querySelector('line')?.getAttribute('x2')).toBe('6')
      expect(
        rightTick?.querySelector('text')?.getAttribute('text-anchor'),
      ).toBe('start')
      expect(Number(rightTick?.querySelector('text')?.getAttribute('x'))).toBe(
        9,
      )
      expect(rightTick?.querySelector('text')?.getAttribute('dy')).toBe(
        '0.32em',
      )
    })

    // Rather than made-up values, such as 0 to 1, beside the left's.
    it('shows only its line while the series on its side are all hidden', async () => {
      const { chart, svg } = await renderBoth({ priceHidden: true })
      const { left, width, top, height } = chart.plot()

      expect(numbersOf(axisOf(svg, 1).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
        left + width,
        left + width,
        top,
        top + height,
      ])
      expect(axisOf(svg, 1).ticks).toEqual([])
      expect(axisOf(svg, 0).ticks.map(({ label }) => label)).toEqual([
        '0',
        '100',
        '200',
        '300',
        '400',
        '500',
      ])
    })

    it('marks the left y scale with no series of its own', async () => {
      const { svg } = await renderBoth({
        right: '<mira-y-axis position="right" />',
        priceAxis: 'left',
      })
      const [leftTicks, rightTicks] = [0, 1].map((index) =>
        axisOf(svg, index).ticks.map(({ y, label }) => ({ y, label })),
      )

      expect(rightTicks).toEqual(leftTicks)
      expect(rightTicks.map(({ label }) => label)).toEqual([
        '0',
        '100',
        '200',
        '300',
        '400',
        '500',
      ])
    })
  })

  it('never cuts its values short, however narrow it is', async () => {
    const { svg } = await render('<mira-y-axis width="10" />')

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      '0',
      '20',
      '40',
      '60',
      '80',
      '100',
    ])
    expect(svg.querySelector('g.mira-y-axis title')).toBeNull()
  })

  it('writes its values with as many decimals as the step between them has', async () => {
    // Steps of 0.05: two decimals, where one would read 0.05 as 0.1.
    expect(await labels([{ solar: -0.17 }, { solar: 0.08 }])).toEqual([
      '-0.2',
      '-0.15',
      '-0.1',
      '-0.05',
      '0',
      '0.05',
      '0.1',
    ])
  })

  it('writes as many decimals as a step under a thousandth has', async () => {
    expect(await labels([{ solar: 0.0003 }])).toEqual([
      '0',
      '0.00005',
      '0.0001',
      '0.00015',
      '0.0002',
      '0.00025',
      '0.0003',
    ])
  })

  it('writes the decimals of an axis of two ticks', async () => {
    const { svg } = await render('<mira-y-axis tickCount="1" />', [
      { solar: 0.5 },
    ])

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual(['0', '0.5'])
  })

  it('keeps the axis close to values on both sides of zero with a count of one', async () => {
    const { svg } = await render('<mira-y-axis tickCount="1" />', [
      { solar: -35 },
      { solar: 87 },
    ])

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      '-100',
      '0',
      '100',
    ])
  })

  it('takes about 5 ticks by default', async () => {
    expect(await labels([{ solar: 75 }])).toEqual(['0', '20', '40', '60', '80'])
  })

  it('writes values of a thousand and more grouped, without decimals', async () => {
    expect(await labels([{ solar: 3500 }])).toEqual([
      '0',
      '500',
      '1,000',
      '1,500',
      '2,000',
      '2,500',
      '3,000',
      '3,500',
    ])
  })

  it('writes its values as tickFormat writes them', async () => {
    const { svg } = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-y-axis [tickFormat]="plain" />
          <mira-line dataKey="solar" />
        </mira-line-chart>
      `,
      {
        data: [{ solar: 2000 }],
        plain: (value: number) => `${value} kWh`,
      },
    )

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      '0 kWh',
      '500 kWh',
      '1000 kWh',
      '1500 kWh',
      '2000 kWh',
    ])
  })

  // A format of numbers would fail on the data's categories, along the x axis.
  it("gives its tickFormat its values alone, not the x axis' categories", async () => {
    const { svg } = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-x-axis dataKey="hour" />
          <mira-y-axis [tickFormat]="fixed" />
          <mira-line dataKey="solar" />
        </mira-line-chart>
      `,
      {
        data: [
          { hour: '06', solar: 0 },
          { hour: '12', solar: 2 },
        ],
        fixed: (value: number) => value.toFixed(1),
      },
    )

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      '0.0',
      '0.5',
      '1.0',
      '1.5',
      '2.0',
    ])
  })

  it("writes its values as numbers read in the app's locale", async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_ID, useValue: 'de' }],
    })

    expect(await labels([{ solar: 3500 }])).toEqual([
      '0',
      '500',
      '1.000',
      '1.500',
      '2.000',
      '2.500',
      '3.000',
      '3.500',
    ])
  })

  it("writes decimals with the app's locale's decimal mark", async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_ID, useValue: 'de' }],
    })

    expect(await labels([{ solar: 0.17 }])).toEqual([
      '0',
      '0,05',
      '0,1',
      '0,15',
      '0,2',
    ])
  })

  it('takes its width and its tick count as attributes too', async () => {
    const { chart, svg } = await render(
      '<mira-y-axis width="40" tickCount="2" />',
    )

    expect(chart.plot().left).toBe(50)
    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      '0',
      '50',
      '100',
    ])
  })

  it('takes its min and its max as attributes too', async () => {
    const { chart, svg } = await render('<mira-y-axis min="-20" max="140" />')

    expect(chart.yScale().domain).toEqual([-20, 140])
    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      '0',
      '50',
      '100',
    ])
  })

  it('runs from the lower of its min and its max to the higher', async () => {
    const { chart } = await render('<mira-y-axis min="90" max="-10" />')

    expect(chart.yScale().domain).toEqual([-10, 90])
    expect(chart.yScale()(90)).toBe(chart.plot().top)
  })

  it('takes a min of 0 as any other', async () => {
    const { chart } = await render(
      '<mira-y-axis min="0" [includeZero]="false" />',
      [{ solar: 19.3 }, { solar: 23.4 }],
    )

    expect(chart.yScale().domain).toEqual([0, 25])
  })

  it('takes a min and a max that are not numbers as none', async () => {
    const { chart } = await render('<mira-y-axis min="auto" max="" />')

    expect(chart.yScale().domain).toEqual([0, 100])
  })

  it('puts no label at an end that is not round', async () => {
    const { chart, svg } = await render('<mira-y-axis min="0" max="90" />')
    const { ticks } = axisOf(svg)

    expect(ticks.map(({ label }) => label)).toEqual([
      '0',
      '20',
      '40',
      '60',
      '80',
    ])
    expect(ticks[4].y).toBeGreaterThan(chart.plot().top)
  })

  it('leaves zero out with includeZero="false"', async () => {
    const { svg } = await render('<mira-y-axis includeZero="false" />', [
      { solar: 19.3 },
      { solar: 23.4 },
    ])

    expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
      '19',
      '20',
      '21',
      '22',
      '23',
      '24',
    ])
  })

  it('draws in --mira-axis-color, and writes 12px values', async () => {
    const { svg } = await render(
      undefined,
      day,
      '--mira-axis-color: rgb(1, 2, 3)',
    )
    const label = styleOf(svg, 'g.mira-y-axis text')

    expect([
      styleOf(svg, 'g.mira-y-axis > line').stroke,
      styleOf(svg, 'g.mira-y-axis > g > line').stroke,
      label.fill,
    ]).toEqual(['rgb(1, 2, 3)', 'rgb(1, 2, 3)', 'rgb(1, 2, 3)'])
    expect(label.fontSize).toBe('12px')
  })

  for (const [scheme, color] of [
    ['light', 'rgb(102, 102, 102)'],
    ['dark', 'rgb(153, 153, 153)'],
  ]) {
    it(`draws in ${color} without --mira-axis-color, on a ${scheme} page`, async () => {
      const { svg } = await render(undefined, day, `color-scheme: ${scheme}`)

      expect(styleOf(svg, 'g.mira-y-axis > line').stroke).toBe(color)
      expect(styleOf(svg, 'g.mira-y-axis text').fill).toBe(color)
    })
  }

  describe('in a horizontal bar chart', () => {
    const appliances = [
      { appliance: 'Heat pump', usage: 43 },
      { appliance: 'Car', usage: 87 },
      { appliance: 'Fridge', usage: 60 },
    ]

    // Renders `axes` in a 400 by 200 horizontal bar chart of `data`, a
    // signal: a plot from 10 to 190 down, a band 60px tall for each of three
    // data, across from the room the y axis takes.
    async function renderAcross(
      axes = '<mira-y-axis dataKey="appliance" />',
      data: object[] = appliances,
      style = '',
      className = '',
    ): Promise<RenderedChart & { data: WritableSignal<object[]> }> {
      const rows = signal(data)
      const rendered = await renderChart(
        `
          <mira-bar-chart
            horizontal
            [data]="rows()"
            [width]="400"
            [height]="200"
            [style]="style"
            [class]="className"
          >
            ${axes}
            <mira-bar dataKey="usage" />
          </mira-bar-chart>
        `,
        {
          rows,
          style,
          className,
          kwh: (value: number) => `${value} kWh`,
          short: (appliance: string) => appliance.slice(0, 3),
          blank: () => '',
        },
      )

      return { ...rendered, data: rows }
    }

    // The width of each label as the svg lays it out.
    function labelWidths(svg: SVGSVGElement): number[] {
      return Array.from(
        svg.querySelectorAll<SVGTextElement>('g.mira-y-axis text'),
        (text) => text.getComputedTextLength(),
      )
    }

    it('labels the data at the middle of their bands, by its dataKey', async () => {
      const { chart, svg } = await renderAcross()
      const { left } = chart.plot()

      expect(axisOf(svg).ticks).toEqual([
        { x: left, y: 40, label: 'Heat pump' },
        { x: left, y: 100, label: 'Car' },
        { x: left, y: 160, label: 'Fridge' },
      ])
    })

    for (const [ends, side] of [
      ['min="20" max="90"', 'left'],
      ['min="-90" max="-20"', 'right'],
    ] as const) {
      it(`draws its line along the ${side} of the plot, nearest zero, with an x axis with ${ends}`, async () => {
        const { chart, svg } = await renderAcross(
          `<mira-x-axis ${ends} /><mira-y-axis dataKey="appliance" />`,
        )
        const { left, width } = chart.plot()
        const x = side === 'left' ? left : left + width

        expect(numbersOf(axisOf(svg).line, ['x1', 'x2'])).toEqual([x, x])
      })
    }

    it('takes as much room as its widest label and its tick: the label starts at the margin', async () => {
      // The widest comes neither first nor last.
      const { chart, svg } = await renderAcross(undefined, [
        { appliance: 'Car', usage: 87 },
        { appliance: 'Heat pump', usage: 43 },
        { appliance: 'Fridge', usage: 60 },
      ])

      // None of them is cut short: the room is for the widest.
      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        'Car',
        'Heat pump',
        'Fridge',
      ])

      const widest = Math.max(...labelWidths(svg))
      // The label ends 9px left of the axis, 6 for the tick and 3 beside it.
      const start = chart.plot().left - 9 - widest

      // The chart's margin is 10px; the room is rounded up to a whole px.
      expect(start).toBeGreaterThanOrEqual(9.5)
      expect(start).toBeLessThan(11.5)
      expect(Number.isInteger(chart.plot().left)).toBeTrue()
    })

    describe('with many bars', () => {
      // What each of a roof's 30 panels made, 'A1' to 'C10': in the chart
      // `renderAcross` draws, a band 6px tall for each.
      const panels = ['A', 'B', 'C'].flatMap((row) =>
        Array.from({ length: 10 }, (_, index) => ({
          appliance: `${row}${index + 1}`,
          usage: 40,
        })),
      )

      // The labels the y axes draw, from the top, on each side.
      function labelsDown(svg: SVGSVGElement): string[][] {
        return Array.from(svg.querySelectorAll('g.mira-y-axis'), (axis) =>
          Array.from(axis.querySelectorAll('text'), (text) =>
            text.textContent!.trim(),
          ),
        )
      }

      // The panels of every `step`th from the first.
      const every = (step: number): string[] =>
        panels
          .filter((_, index) => index % step === 0)
          .map(({ appliance }) => appliance)

      it('keeps every second, third… label from the top, as many as have room one above another, each with its tick', async () => {
        // 12px labels, and 6px between them: every third band has room, 18px
        // apart.
        const { chart, svg } = await renderAcross(undefined, panels)
        const ticks = Array.from(
          svg.querySelectorAll('g.mira-y-axis > g'),
          (tick) => translation(tick).y,
        )

        expect(labelsDown(svg)).toEqual([every(3)])
        expect(ticks).toEqual(
          every(3).map((_, index) => chart.yScale()(index * 3)),
        )
      })

      it('labels every bar again as the chart grows taller', async () => {
        const height = signal(200)
        const { fixture, svg } = await renderChart(
          `
            <mira-bar-chart horizontal [data]="panels" [width]="400" [height]="height()">
              <mira-y-axis dataKey="appliance" />
              <mira-bar dataKey="usage" />
            </mira-bar-chart>
          `,
          { panels, height },
        )

        // A band 26px tall for each.
        height.set(800)
        await fixture.whenStable()

        expect(labelsDown(svg)).toEqual([every(1)])
      })

      it('keeps as many as have room in the size of font the page gives them', async () => {
        const rule = document.createElement('style')

        rule.textContent = '.mira-spec-large text { font-size: 24px }'
        document.head.append(rule)

        try {
          // 24px labels: every fifth band has room, 30px apart.
          const { svg } = await renderAcross(
            undefined,
            panels,
            '',
            'mira-spec-large',
          )

          expect(labelsDown(svg)).toEqual([every(5)])
        } finally {
          rule.remove()
        }
      })

      it("keeps as many as have room in the axes' own font size on the server", async () => {
        TestBed.configureTestingModule({
          providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
        })

        const { svg } = await renderAcross(undefined, panels)

        expect(labelsDown(svg)).toEqual([every(3)])
      })

      it('keeps the ticks of bars without a label, which take no room', async () => {
        // A name for every tenth panel alone: 60px apart, room for each.
        const { chart, svg } = await renderAcross(
          undefined,
          panels.map((panel, index) =>
            index % 10 === 0 ? panel : { usage: panel.usage },
          ),
        )

        expect(chart.yScale().ticks.length).toBe(30)
        expect(labelsDown(svg)[0].filter((label) => label !== '')).toEqual([
          'A1',
          'B1',
          'C1',
        ])
      })

      it('keeps as many as have room by the taller labels of the two axes', async () => {
        // The left axis writes nothing, the right one the panels' names.
        const { chart } = await renderAcross(
          '<mira-y-axis dataKey="appliance" [tickFormat]="blank" /><mira-y-axis position="right" />',
          panels,
        )

        expect(chart.yScale().ticks.length).toBe(10)
      })

      it('keeps as many as have room on the right too', async () => {
        const { svg } = await renderAcross(
          '<mira-y-axis position="right" dataKey="appliance" />',
          panels,
        )

        expect(labelsDown(svg)).toEqual([every(3)])
      })

      it('keeps the same labels on both sides, as many as have room on each', async () => {
        const { svg } = await renderAcross(
          '<mira-y-axis dataKey="appliance" /><mira-y-axis position="right" />',
          panels,
        )

        expect(labelsDown(svg)).toEqual([every(3), every(3)])
      })
    })

    it('labels each bar where their labels have room down the axis, however long they are', async () => {
      // Five bands 30px tall, under an x axis.
      const names = [
        'Washing machine and dryer',
        'Electric car charger',
        'Fridge and freezer',
        'Heat pump and boiler',
        'Dishwasher',
      ]
      const { chart, svg } = await renderAcross(
        '<mira-x-axis /><mira-y-axis dataKey="appliance" />',
        names.map((appliance) => ({ appliance, usage: 40 })),
      )

      expect(chart.yScale().ticks.length).toBe(5)
      expect(svg.querySelectorAll('g.mira-y-axis > g').length).toBe(5)
    })

    it('takes the room of its ticks alone without data', async () => {
      const { chart } = await renderAcross(undefined, [])

      expect(chart.plot().left).toBe(10 + 9)
    })

    it('measures its labels again as they change', async () => {
      const rendered = await renderAcross()
      const before = rendered.chart.plot().left

      rendered.data.set([
        { appliance: 'Heat pump and boiler', usage: 43 },
        { appliance: 'Car', usage: 87 },
      ])
      await rendered.fixture.whenStable()

      const widest = Math.max(...labelWidths(rendered.svg))

      expect(rendered.chart.plot().left).toBeGreaterThan(before)
      expect(rendered.chart.plot().left - 9 - widest).toBeLessThan(11.5)
    })

    it('takes the room of its labels as its tickFormat writes them, and follows it as it changes', async () => {
      const format = signal((appliance: string) => appliance.slice(0, 3))
      const { chart, fixture, svg } = await renderChart(
        `
          <mira-bar-chart horizontal [data]="appliances" [width]="400" [height]="200">
            <mira-y-axis dataKey="appliance" [tickFormat]="format()" />
            <mira-bar dataKey="usage" />
          </mira-bar-chart>
        `,
        { appliances, format },
      )
      // Where the widest label starts: at the chart's margin, 10px, or the
      // part of a px the room is rounded up by after it.
      const startOfWidest = (): number =>
        chart.plot().left - 9 - Math.max(...labelWidths(svg))
      const starts = [startOfWidest()]
      const narrow = chart.plot().left

      format.set((appliance) => `${appliance}, 2026`)
      await fixture.whenStable()
      starts.push(startOfWidest())

      expect(chart.plot().left).toBeGreaterThan(narrow + 40)

      for (const start of starts) {
        expect(start).toBeGreaterThanOrEqual(9.5)
        expect(start).toBeLessThan(11.5)
      }
    })

    it('measures its labels in the font the page gives them', async () => {
      const { chart, svg } = await renderAcross(
        undefined,
        appliances,
        'font-family: monospace',
      )
      const start = chart.plot().left - 9 - Math.max(...labelWidths(svg))

      expect(start).toBeGreaterThanOrEqual(9.5)
      expect(start).toBeLessThan(11.5)
    })

    it("takes at most a third of the chart's width", async () => {
      const { chart } = await renderAcross(undefined, [
        { appliance: 'Pool pump, filter and heating system', usage: 43 },
      ])

      expect(chart.plot().left).toBe(10 + 400 / 3)
    })

    it('cuts a label past a third of the chart short with an ellipsis, and keeps its whole text for the pointer', async () => {
      const pool = 'Pool pump, filter and heating system'
      const { chart, svg } = await renderAcross(undefined, [
        { appliance: 'Heat pump', usage: 43 },
        { appliance: pool, usage: 20 },
      ])
      const [heat, cut] = Array.from(svg.querySelectorAll('g.mira-y-axis > g'))
      const text = cut.querySelector<SVGTextElement>('text')!
      const label = text.textContent!.trim()
      // It starts at the chart's margin, or after it by less than the letter
      // and the space a longer start would have: the longest start that fits.
      const start = chart.plot().left - 9 - text.getComputedTextLength()

      expect(label).toMatch(/…$/)
      expect(pool.startsWith(label.slice(0, -1))).toBeTrue()
      expect(cut.querySelector('title')?.textContent).toBe(pool)
      expect(start).toBeGreaterThanOrEqual(9.5)
      expect(start).toBeLessThan(10 + 12)
      // A label that fits stays whole, without a title.
      expect(heat.querySelector('text')?.textContent?.trim()).toBe('Heat pump')
      expect(heat.querySelector('title')).toBeNull()
    })

    it('cuts labels short to the width it is given', async () => {
      const { svg } = await renderAcross(
        '<mira-y-axis dataKey="appliance" width="40" />',
        [
          { appliance: 'Heat pump', usage: 43 },
          { appliance: 'TV', usage: 5 },
          { appliance: 'Washing machine', usage: 20 },
        ],
      )
      const ticks = Array.from(svg.querySelectorAll('g.mira-y-axis > g'))

      // 31px for each label, beside the 9 of its tick.
      for (const tick of ticks) {
        expect(
          tick.querySelector<SVGTextElement>('text')!.getComputedTextLength(),
        ).toBeLessThanOrEqual(31.5)
      }

      expect(
        ticks.map((tick) => tick.querySelector('title')?.textContent),
      ).toEqual(['Heat pump', undefined, 'Washing machine'])
    })

    it('cuts labels short by their characters on the server', async () => {
      TestBed.configureTestingModule({
        providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
      })

      const { svg } = await renderAcross(undefined, [
        { appliance: 'Pool pump, filter and heating system', usage: 20 },
      ])

      // A third of the chart, less the 9 of the tick: 17 characters of 7.2px.
      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        'Pool pump, filte…',
      ])
    })

    it('cuts labels short by their characters on the server, to the width it is given too', async () => {
      TestBed.configureTestingModule({
        providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
      })

      const { svg } = await renderAcross(
        '<mira-y-axis dataKey="appliance" width="64" />',
        [{ appliance: 'Electric car charger', usage: 20 }],
      )

      // 55px beside the 9 of the tick: 7 characters of 7.2px.
      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual(['Electr…'])
    })

    it('takes the room it is given, whatever its labels', async () => {
      const { chart } = await renderAcross(
        '<mira-y-axis dataKey="appliance" width="100" />',
      )

      expect(chart.plot().left).toBe(110)
    })

    it('measures the labels on the right too, with position="right"', async () => {
      const { chart, svg } = await renderAcross(
        '<mira-y-axis position="right" dataKey="appliance" />',
      )
      const { left, width } = chart.plot()
      const widest = Math.max(...labelWidths(svg))
      // The label starts 9px right of the axis.
      const end = left + width + 9 + widest

      // The chart's margin on the right is 20px.
      expect(400 - 20 - end).toBeGreaterThanOrEqual(-0.5)
      expect(400 - 20 - end).toBeLessThan(1.5)
    })

    it('estimates its room by the number of characters on the server', async () => {
      TestBed.configureTestingModule({
        providers: [{ provide: PLATFORM_ID, useValue: 'server' }],
      })

      const { chart } = await renderAcross()

      // 'Heat pump': 9 characters, 7.2px each at 12px, rounded up, and 9 for
      // the tick and beside it.
      expect(chart.plot().left).toBe(10 + 65 + 9)
    })

    it('estimates its room by the number of characters where the page cannot measure text, as a test DOM cannot', async () => {
      spyOn(HTMLCanvasElement.prototype, 'getContext').and.returnValue(null)

      const { chart } = await renderAcross()

      // 'Heat pump': 9 characters, 7.2px each at 12px, rounded up, and 9 for
      // the tick and beside it.
      expect(chart.plot().left).toBe(10 + 65 + 9)
    })

    it('measures its labels as it comes, before the page is painted', async () => {
      const shown = signal(false)
      const { chart, svg } = await renderChart(
        `
          <mira-bar-chart horizontal [data]="appliances" [width]="400" [height]="200">
            @if (shown()) {
              <mira-y-axis dataKey="appliance" />
            }
            <mira-bar dataKey="usage" />
          </mira-bar-chart>
        `,
        { appliances, shown },
      )

      shown.set(true)
      // No frame in between, so no ResizeObserver: a tick right away.
      TestBed.tick()

      const start = chart.plot().left - 9 - Math.max(...labelWidths(svg))

      expect(start).toBeGreaterThanOrEqual(9.5)
      expect(start).toBeLessThan(11.5)
    })

    it('stops watching its labels once it goes, as the chart stops watching its size', async () => {
      const { fixture } = await renderAcross()
      const disconnect = spyOn(
        ResizeObserver.prototype,
        'disconnect',
      ).and.callThrough()

      fixture.destroy()

      expect(disconnect).toHaveBeenCalledTimes(2)
    })

    it('measures its labels again as the page restyles them', async () => {
      const family = signal('serif')
      const rendered = await renderChart(
        `
          <div [style.font-family]="family()">
            <mira-bar-chart
              horizontal
              [data]="appliances"
              [width]="400"
              [height]="200"
            >
              <mira-y-axis dataKey="appliance" />
              <mira-bar dataKey="usage" />
            </mira-bar-chart>
          </div>
        `,
        { appliances, family },
      )

      family.set('monospace')
      await nextFrame(rendered)
      await nextFrame(rendered)

      const start =
        rendered.chart.plot().left - 9 - Math.max(...labelWidths(rendered.svg))

      expect(start).toBeGreaterThanOrEqual(9.5)
      expect(start).toBeLessThan(11.5)
    })

    it('measures its labels again as they change size in the same style, as a web font that arrives makes them', async () => {
      const caps = signal('normal')
      const rendered = await renderChart(
        `
          <div [style.font-variant-caps]="caps()">
            <mira-bar-chart
              horizontal
              [data]="appliances"
              [width]="400"
              [height]="200"
            >
              <mira-y-axis dataKey="appliance" />
              <mira-bar dataKey="usage" />
            </mira-bar-chart>
          </div>
        `,
        { appliances, caps },
      )
      const measure = spyOn(
        CanvasRenderingContext2D.prototype,
        'measureText',
      ).and.callThrough()

      // Small capitals change the labels' size, but not the font they're
      // measured in.
      caps.set('small-caps')
      await nextFrame(rendered)
      await nextFrame(rendered)

      expect(measure).toHaveBeenCalledWith('Heat pump')
    })

    it('measures its labels with the room between letters the page gives them', async () => {
      const { chart, svg } = await renderAcross(
        undefined,
        appliances,
        'letter-spacing: 3px',
      )
      const start = chart.plot().left - 9 - Math.max(...labelWidths(svg))

      expect(start).toBeGreaterThanOrEqual(9.5)
      expect(start).toBeLessThan(11.5)
    })

    it('measures its labels as a rule of the page for text draws them', async () => {
      const rule = document.createElement('style')

      rule.textContent = '.mira-spec-bold text { font-weight: 700 }'
      document.head.append(rule)

      try {
        const { chart, svg } = await renderAcross(
          undefined,
          [
            { appliance: 'Washing machine', usage: 43 },
            { appliance: 'Car', usage: 87 },
          ],
          '',
          'mira-spec-bold',
        )
        const start = chart.plot().left - 9 - Math.max(...labelWidths(svg))

        expect(start).toBeGreaterThanOrEqual(9.5)
        expect(start).toBeLessThan(11.5)
      } finally {
        rule.remove()
      }
    })

    it('moves the bars as new labels change its room, along with their values, and plays the move on as it measures them again', async () => {
      const rendered = await renderAcross(
        undefined,
        appliances,
        '--mira-animation-duration: 1000ms',
      )
      const before = rendered.chart.plot().left

      rendered.data.set([
        { appliance: 'Heat pump and boiler', usage: 30 },
        { appliance: 'Car', usage: 87 },
        { appliance: 'Fridge', usage: 60 },
      ])
      await rendered.fixture.whenStable()

      expect(rendered.chart.plot().left).toBeGreaterThan(before)
      expect(rendered.chart.animationProgress()).toBe(0)

      // The axis changes size, and measures its labels again, a frame later:
      // the move plays on.
      await nextFrame(rendered)
      await nextFrame(rendered)

      expect(chartElementOf(rendered).getAnimations().length).toBe(1)
      expect(rendered.chart.animationProgress()).toBeLessThan(1)
    })

    it('labels the data as its tickFormat writes their categories', async () => {
      const { svg } = await renderAcross(
        '<mira-y-axis dataKey="usage" [tickFormat]="kwh" />',
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '43 kWh',
        '87 kWh',
        '60 kWh',
      ])
    })

    // The format would fail on a category that isn't there.
    it('leaves the label of a datum without a category empty, with a tickFormat too', async () => {
      const { svg } = await renderAcross(
        '<mira-y-axis dataKey="appliance" [tickFormat]="short" />',
        [{ appliance: 'Heat pump', usage: 43 }, { usage: 87 }],
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual(['Hea', ''])
    })

    // It measures what the format gives back, and a look-up can give nothing.
    it('leaves a label empty where its tickFormat finds nothing to write', async () => {
      const names: Record<string, string> = { hp: 'Heat pump' }
      const { svg } = await renderChart(
        `
          <mira-bar-chart horizontal [data]="data" [width]="400" [height]="200">
            <mira-y-axis dataKey="id" [tickFormat]="nameOf" />
            <mira-bar dataKey="usage" />
          </mira-bar-chart>
        `,
        {
          data: [
            { id: 'hp', usage: 43 },
            { id: 'new', usage: 87 },
          ],
          nameOf: (id: string) => names[id],
        },
      )

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        'Heat pump',
        '',
      ])
    })

    it('labels the data on each side as the axis there writes them, or as they are', async () => {
      const { svg } = await renderAcross(`
        <mira-y-axis dataKey="appliance" [tickFormat]="short" />
        <mira-y-axis position="right" />
      `)

      expect(
        [0, 1].map((index) =>
          axisOf(svg, index).ticks.map(({ label }) => label),
        ),
      ).toEqual([
        ['Hea', 'Car', 'Fri'],
        ['Heat pump', 'Car', 'Fridge'],
      ])
    })

    it('labels the data by their indexes without a dataKey', async () => {
      const { svg } = await renderAcross('<mira-y-axis />')

      expect(axisOf(svg).ticks.map(({ label }) => label)).toEqual([
        '0',
        '1',
        '2',
      ])
    })

    it('draws its line down the plot at zero: along its left edge for values above zero', async () => {
      const { chart, svg } = await renderAcross()
      const { left } = chart.plot()

      expect(chart.xScale()(0)).toBe(left)
      expect(numbersOf(axisOf(svg).line, ['x1', 'x2', 'y1', 'y2'])).toEqual([
        left,
        left,
        10,
        190,
      ])
    })

    it('draws its line at zero, where values below it run left from, its ticks and labels beside the plot', async () => {
      const { chart, svg } = await renderAcross(undefined, [
        { appliance: 'Solar', usage: -35 },
        { appliance: 'Car', usage: 87 },
      ])
      const zero = chart.xScale()(0)
      const { left } = chart.plot()

      expect(zero).toBeGreaterThan(left)
      expect(numbersOf(axisOf(svg).line, ['x1', 'x2'])).toEqual([zero, zero])
      expect(axisOf(svg).ticks.map(({ x }) => x)).toEqual([left, left])
    })

    it('labels the data right of the plot with position="right", its line along the right edge', async () => {
      const { chart, svg } = await renderAcross(
        '<mira-y-axis position="right" dataKey="appliance" />',
        [
          { appliance: 'Solar', usage: -35 },
          { appliance: 'Car', usage: 87 },
        ],
      )
      const { left, width } = chart.plot()

      expect(axisOf(svg).ticks).toEqual([
        { x: left + width, y: 55, label: 'Solar' },
        { x: left + width, y: 145, label: 'Car' },
      ])
      expect(numbersOf(axisOf(svg).line, ['x1', 'x2'])).toEqual([
        left + width,
        left + width,
      ])
    })
  })
})
