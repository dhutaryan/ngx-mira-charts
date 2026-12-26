import { LOCALE_ID, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'

import { MiraBarChart } from '../bar-chart/bar-chart'
import { MiraLineChart } from '../line-chart/line-chart'

import {
  type RenderedChart,
  TOOLTIP_GAP,
  dispatchPointer,
  leave,
  nextFrame,
  placeOf,
  pointAt,
  renderChart,
  shownTooltip,
  styleOf,
  tooltipFrameOf,
} from '../../spec-helpers/chart'
import { TooltipSource } from './tooltip-source'

// The title of the tooltip's own box, and its rows: a swatch, a name and a
// value each.
function contentOf(frame: HTMLElement): {
  label: string | undefined
  rows: Array<{ color: string; name: string; value: string }>
} {
  const cells = Array.from(
    frame.querySelectorAll('.mira-tooltip > span'),
  ) as HTMLElement[]
  const rows = []

  for (let i = 0; i < cells.length; i += 3) {
    rows.push({
      color: getComputedStyle(cells[i]).backgroundColor,
      name: cells[i + 1].textContent?.trim() ?? '',
      value: cells[i + 2].textContent?.trim() ?? '',
    })
  }

  return {
    label: frame.querySelector('.mira-tooltip-label')?.textContent?.trim(),
    rows,
  }
}

describe('MiraTooltip', () => {
  const day = [
    { hour: '06', solar: 3, usage: 10 },
    { hour: '12', solar: 87, usage: 40 },
    { hour: '18', solar: 40, usage: 60 },
  ]

  // Renders `content`, a tooltip among it, in a line chart of `data`, 400 by
  // 200 unless `size` says otherwise, in a div with `style`. The content by
  // default has an x axis of no height, for the labels: a plot from 10 to 380
  // across and from 10 to 190 down, with a datum at 10, 195 and 380.
  function render(
    content = `
      <mira-x-axis dataKey="hour" [height]="0" />
      <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
      <mira-line dataKey="usage" stroke="#3b82f6" />
      <mira-tooltip />
    `,
    data: object[] = day,
    style = '',
    size = '[width]="400" [height]="200"',
  ): Promise<RenderedChart> {
    return renderChart(
      `
        <div [style]="style">
          <mira-line-chart [data]="data" ${size}>
            ${content}
          </mira-line-chart>
        </div>
      `,
      { data, style },
    )
  }

  // A tooltip with `box`, markup of your own, in a line chart of `day`; the
  // host carries `fields` for it. Its box is as big as that markup, so its
  // size is all that places it.
  function renderBox(
    box: string,
    fields: object = {},
    size = '[width]="400" [height]="200"',
  ): Promise<RenderedChart> {
    return renderChart(
      `
        <mira-line-chart [data]="data" ${size}>
          <mira-line dataKey="solar" />
          <mira-line dataKey="usage" />
          <mira-tooltip>
            <ng-template miraTooltipContent let-items>${box}</ng-template>
          </mira-tooltip>
        </mira-line-chart>
      `,
      { data: day, ...fields },
    )
  }

  // Each kind of chart gives the tooltip what it has under the pointer.
  for (const kind of ['line', 'area', 'bar'] as const) {
    it(`shows the values at the datum under the pointer in a ${kind} chart`, async () => {
      const rendered = await renderChart(
        `
          <mira-${kind}-chart [data]="day" [width]="400" [height]="200">
            <mira-x-axis dataKey="hour" [height]="0" />
            <mira-${kind} dataKey="solar" name="Solar" />
            <mira-tooltip />
          </mira-${kind}-chart>
        `,
        { day },
      )

      await pointAt(rendered, 195, 100)

      const { label, rows } = contentOf(shownTooltip(rendered))

      expect([
        label,
        rows.map(({ name, value }) => `${name} ${value}`),
      ]).toEqual(['12', ['Solar 87']])
    })
  }

  it('shows nothing while the pointer is off the plot', async () => {
    const rendered = await render()

    expect(tooltipFrameOf(rendered)).toBeNull()

    await pointAt(rendered, 5, 100)

    expect(tooltipFrameOf(rendered)).toBeNull()
  })

  it("shows the datum's label, then a row for each series in the order written", async () => {
    const rendered = await render()

    await pointAt(rendered, 200, 50)

    expect(contentOf(shownTooltip(rendered))).toEqual({
      label: '12',
      rows: [
        { color: 'rgb(217, 119, 6)', name: 'Solar', value: '87' },
        { color: 'rgb(59, 130, 246)', name: 'usage', value: '40' },
      ],
    })
  })

  it('marks a series without a color of its own in the one the palette gives it', async () => {
    const rendered = await render(`
      <mira-line dataKey="solar" stroke="#d97706" />
      <mira-line dataKey="usage" />
      <mira-tooltip />
    `)

    await pointAt(rendered, 200, 50)

    expect(
      contentOf(shownTooltip(rendered)).rows.map(({ color }) => color),
    ).toEqual(['rgb(217, 119, 6)', 'rgb(37, 125, 224)'])
  })

  it('puts the label on a line of its own, over the rows', async () => {
    const rendered = await render()

    await pointAt(rendered, 200, 50)

    const frame = shownTooltip(rendered)
    const label = frame.querySelector('.mira-tooltip-label')
    const swatch = frame.querySelector('.mira-tooltip-swatch')

    expect(label?.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      swatch?.getBoundingClientRect().top ?? -1,
    )
  })

  it('leaves out a hidden series, and a series with no value at the datum', async () => {
    const rendered = await render(
      `
        <mira-line dataKey="solar" />
        <mira-line dataKey="usage" [hidden]="true" />
        <mira-line dataKey="wind" />
        <mira-tooltip />
      `,
      [
        { solar: 3, usage: 10 },
        { solar: 87, usage: 40, wind: 5 },
        { solar: 40 },
      ],
    )

    await pointAt(rendered, 200, 50)

    expect(
      contentOf(shownTooltip(rendered)).rows.map(({ name }) => name),
    ).toEqual(['solar', 'wind'])

    await pointAt(rendered, 370, 50)

    expect(
      contentOf(shownTooltip(rendered)).rows.map(({ name }) => name),
    ).toEqual(['solar'])
  })

  it('keeps each row with its series, as a series before it is hidden, shown again or has no value', async () => {
    const usageHidden = signal(false)
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-x-axis dataKey="hour" [height]="0" />
          <mira-line dataKey="solar" />
          <mira-line dataKey="usage" [hidden]="usageHidden()" />
          <mira-line dataKey="wind" />
          <mira-tooltip />
        </mira-line-chart>
      `,
      {
        data: [
          { solar: 3, usage: 10, wind: 5 },
          { solar: 87, wind: 9 },
        ],
        usageHidden,
      },
    )
    // The cells of wind's row themselves: its swatch, its name and its value.
    const windRow = (): Element[] => {
      const cells = Array.from(
        shownTooltip(rendered).querySelectorAll('.mira-tooltip > span'),
      )
      const name = cells.findIndex(
        (cell) => cell.textContent?.trim() === 'wind',
      )

      return cells.slice(name - 1, name + 2)
    }
    // The very elements, in order: toEqual would compare their markup.
    const same = (actual: Element[], expected: Element[]): boolean =>
      actual.length === expected.length &&
      actual.every((element, index) => element === expected[index])

    await pointAt(rendered, 20, 50)

    const wind = windRow()

    usageHidden.set(true)
    await rendered.fixture.whenStable()

    expect(same(windRow(), wind))
      .withContext('a series before it is hidden')
      .toBeTrue()

    usageHidden.set(false)
    await rendered.fixture.whenStable()

    expect(same(windRow(), wind))
      .withContext('a series before it is shown again')
      .toBeTrue()

    await pointAt(rendered, 370, 50)

    expect(
      contentOf(shownTooltip(rendered)).rows.map(({ name }) => name),
    ).toEqual(['solar', 'wind'])
    expect(same(windRow(), wind))
      .withContext('a series before it has no value at the datum')
      .toBeTrue()
  })

  it('shows a row for each series, with no warning, where two series are alike', async () => {
    const warn = spyOn(console, 'warn')
    const rendered = await render(
      `
        <mira-x-axis dataKey="hour" [height]="0" />
        <mira-line dataKey="solar" stroke="#d97706" />
        <mira-line dataKey="solar" stroke="#d97706" />
        <mira-tooltip />
      `,
    )

    await pointAt(rendered, 200, 50)
    await pointAt(rendered, 370, 50)

    expect(contentOf(shownTooltip(rendered)).rows).toEqual([
      { color: 'rgb(217, 119, 6)', name: 'solar', value: '40' },
      { color: 'rgb(217, 119, 6)', name: 'solar', value: '40' },
    ])
    expect(warn).not.toHaveBeenCalled()
  })

  it('shows nothing at a datum where no visible series has a value', async () => {
    const rendered = await render(
      `
        <mira-line dataKey="solar" />
        <mira-line dataKey="usage" [hidden]="true" />
        <mira-tooltip />
      `,
      [{ solar: 3 }, { usage: 40 }, { solar: 40 }],
    )

    await pointAt(rendered, 200, 50)

    expect(rendered.chart.activeIndex()).toBe(1)
    expect(tooltipFrameOf(rendered)).toBeNull()
  })

  it('goes once the pointer leaves', async () => {
    const rendered = await render()

    await pointAt(rendered, 200, 50)
    await leave(rendered)

    expect(tooltipFrameOf(rendered)).toBeNull()
  })

  it('writes three decimals at most, and three digits of their own below 1', async () => {
    const rendered = await render(
      `
        <mira-line dataKey="a" />
        <mira-line dataKey="b" />
        <mira-line dataKey="c" />
        <mira-line dataKey="d" />
        <mira-line dataKey="e" />
        <mira-line dataKey="f" />
        <mira-tooltip />
      `,
      [
        {
          a: 1234.5678,
          b: 0.00041234,
          c: -0.25,
          d: 12.3456,
          e: 0,
          f: -1234.5678,
        },
      ],
    )

    await pointAt(rendered, 195, 50)

    expect(
      contentOf(shownTooltip(rendered)).rows.map(({ value }) => value),
    ).toEqual(['1,234.568', '0.000412', '-0.25', '12.346', '0', '-1,234.568'])
  })

  it('writes a value of -0 as "0"', async () => {
    const rendered = await render('<mira-line dataKey="a" /><mira-tooltip />', [
      { a: -0 },
    ])

    await pointAt(rendered, 195, 50)

    expect(contentOf(shownTooltip(rendered)).rows[0].value).toBe('0')
  })

  for (const [formats, title] of [
    ['[tickFormat]="short"', 'Jan'],
    ['[tickFormat]="short" [labelFormat]="full"', 'January'],
  ]) {
    it(`titles its box with the datum's category as the x axis writes it, with ${formats}`, async () => {
      const rendered = await renderChart(
        `
          <mira-bar-chart [data]="data" [width]="400" [height]="200">
            <mira-x-axis dataKey="month" ${formats} />
            <mira-bar dataKey="solar" />
            <mira-tooltip />
          </mira-bar-chart>
        `,
        {
          data: [{ month: 0, solar: 3 }],
          short: (month: number) => ['Jan', 'Feb'][month],
          full: (month: number) => ['January', 'February'][month],
        },
      )

      await pointAt(rendered, 195, 100)

      expect(contentOf(shownTooltip(rendered)).label).toBe(title)
    })
  }

  it('titles its box as the y axis writes the category in a horizontal bar chart', async () => {
    const rendered = await renderChart(
      `
        <mira-bar-chart horizontal [data]="data" [width]="400" [height]="200">
          <mira-y-axis dataKey="month" [tickFormat]="short" />
          <mira-bar dataKey="solar" />
          <mira-tooltip />
        </mira-bar-chart>
      `,
      {
        data: [{ month: 'January', solar: 3 }],
        short: (month: string) => month.slice(0, 3),
      },
    )

    await pointAt(rendered, 195, 100)

    expect(contentOf(shownTooltip(rendered)).label).toBe('Jan')
  })

  it("titles its box, on a number axis, with the x axis' format of the datum's value", async () => {
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-x-axis type="number" dataKey="day" [height]="0" [tickFormat]="dayOf" />
          <mira-line dataKey="solar" />
          <mira-tooltip />
        </mira-line-chart>
      `,
      {
        data: [
          { day: 1, solar: 3 },
          { day: 2, solar: 87 },
        ],
        dayOf: (value: number) => `day ${value}`,
      },
    )

    await pointAt(rendered, 30, 50)

    expect(contentOf(shownTooltip(rendered)).label).toBe('day 1')
  })

  it("titles its box with the x axis' labelFormat, finer than its ticks", async () => {
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-x-axis
            type="number"
            dataKey="day"
            [height]="0"
            [tickFormat]="weekOf"
            [labelFormat]="dayOf"
          />
          <mira-line dataKey="solar" />
          <mira-tooltip />
        </mira-line-chart>
      `,
      {
        data: [
          { day: 1, solar: 3 },
          { day: 2, solar: 87 },
        ],
        weekOf: (value: number) => `week ${Math.ceil(value / 7)}`,
        dayOf: (value: number) => `day ${value}`,
      },
    )

    await pointAt(rendered, 30, 50)

    expect(contentOf(shownTooltip(rendered)).label).toBe('day 1')
  })

  it("writes the values in the app's locale", async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_ID, useValue: 'de' }],
    })

    const rendered = await render(
      `
        <mira-line dataKey="a" />
        <mira-line dataKey="b" />
        <mira-tooltip />
      `,
      [{ a: 1234.5678, b: 0.5 }],
    )

    await pointAt(rendered, 195, 50)

    expect(
      contentOf(shownTooltip(rendered)).rows.map(({ value }) => value),
    ).toEqual(['1.234,568', '0,5'])
  })

  describe('the text of its values', () => {
    const data = [
      { day: 1, usage: 380, price: 0.34 },
      { day: 2, usage: 340, price: 0.3 },
    ]
    const kwh = (value: number): string => `${value} kWh`
    const euros = (value: number): string => `€${value.toFixed(2)}`
    const bars = (value: number): string => '|'.repeat(value / 100)

    // Renders a chart of the data with `content`, 400 by 200, and points at its
    // first datum: a line chart, unless `kind` says otherwise, with
    // `attributes`. The host carries `fields` besides the formats.
    async function renderAt(
      content: string,
      { kind = 'line', attributes = '', fields = {} } = {},
    ): Promise<RenderedChart> {
      const rendered = await renderChart(
        `
          <mira-${kind}-chart ${attributes} [data]="data" [width]="400" [height]="200">
            ${content}
            <mira-tooltip />
          </mira-${kind}-chart>
        `,
        { data, kwh, euros, bars, ...fields },
      )

      await pointAt(rendered, 90, 50)

      return rendered
    }

    function valuesOf(rendered: RenderedChart): string[] {
      return contentOf(shownTooltip(rendered)).rows.map(({ value }) => value)
    }

    it("is written by the tickFormat of the y axis on each series' side, not by the x axis'", async () => {
      const rendered = await renderAt(`
        <mira-x-axis type="number" dataKey="day" [tickFormat]="bars" />
        <mira-y-axis [tickFormat]="kwh" />
        <mira-y-axis position="right" [tickFormat]="euros" />
        <mira-line dataKey="price" yAxis="right" />
        <mira-line dataKey="usage" />
      `)

      expect(valuesOf(rendered)).toEqual(['€0.34', '380 kWh'])
    })

    for (const kind of ['line', 'area', 'bar'] as const) {
      it(`is written by the valueFormat of a series that has one, before its axis, in a ${kind} chart`, async () => {
        const rendered = await renderAt(
          `
            <mira-y-axis [tickFormat]="kwh" />
            <mira-${kind} dataKey="usage" [valueFormat]="bars" />
            <mira-${kind} dataKey="usage" />
          `,
          { kind },
        )

        expect(valuesOf(rendered)).toEqual(['|||', '380 kWh'])
      })
    }

    it('is written by the valueFormat of a series in a chart without a y axis', async () => {
      const rendered = await renderAt(`
        <mira-line dataKey="price" [valueFormat]="euros" />
        <mira-line dataKey="price" />
      `)

      expect(valuesOf(rendered)).toEqual(['€0.34', '0.34'])
    })

    for (const [axis, series] of [
      ['left', 'right'],
      ['right', 'left'],
    ]) {
      it(`is written by a lone axis on the ${axis} for the series on the ${series}, which it marks`, async () => {
        const rendered = await renderAt(`
          <mira-y-axis position="${axis}" [tickFormat]="kwh" />
          <mira-line dataKey="usage" yAxis="${series}" />
        `)

        expect(valuesOf(rendered)).toEqual(['380 kWh'])
      })

      it(`is a number on the ${series} with an axis on the ${axis} alone, while series are measured on both`, async () => {
        const rendered = await renderAt(`
          <mira-y-axis position="${axis}" [tickFormat]="kwh" />
          <mira-line dataKey="usage" yAxis="${axis}" />
          <mira-line dataKey="price" yAxis="${series}" />
        `)

        expect(valuesOf(rendered)).toEqual(['380 kWh', '0.34'])
      })
    }

    // The axis' ticks are 100 apart, without decimals: the value keeps its own.
    it("is a number where its own side's axis has no tickFormat, with its own decimals, whatever the other axis'", async () => {
      const rendered = await renderAt(
        `
          <mira-y-axis />
          <mira-y-axis position="right" [tickFormat]="kwh" />
          <mira-line dataKey="usage" />
        `,
        { fields: { data: [{ usage: 380.125 }] } },
      )

      expect(valuesOf(rendered)).toEqual(['380.125'])
    })

    it('is written by the tickFormat of the x axis in a horizontal bar chart, which marks the values there', async () => {
      const rendered = await renderAt(
        `
          <mira-x-axis [tickFormat]="kwh" [labelFormat]="bars" />
          <mira-y-axis [tickFormat]="euros" />
          <mira-bar dataKey="usage" />
          <mira-bar dataKey="price" [valueFormat]="euros" />
        `,
        { kind: 'bar', attributes: 'horizontal' },
      )

      expect(valuesOf(rendered)).toEqual(['380 kWh', '€0.34'])
    })

    it('takes the value as it is in the data, and nothing else, nor anything for a series without one', async () => {
      const format = jasmine.createSpy('format').and.returnValue('text')
      const rendered = await renderAt(
        `
          <mira-line dataKey="kwh" [valueFormat]="format" />
          <mira-line dataKey="wind" [valueFormat]="format" />
        `,
        { fields: { data: [{ kwh: 1234.56789 }], format } },
      )

      expect(valuesOf(rendered)).toEqual(['text'])
      expect(format.calls.allArgs()).toEqual([[1234.56789]])
    })

    it('follows the formats as they change, come and go', async () => {
      const own = signal<((value: number) => string) | undefined>(undefined)
      const axis = signal<((value: number) => string) | undefined>(kwh)
      const rendered = await renderAt(
        `
          <mira-y-axis [tickFormat]="axis()" />
          <mira-line dataKey="usage" [valueFormat]="own()" />
        `,
        { fields: { own, axis } },
      )
      const seen = [valuesOf(rendered)]

      for (const change of [
        () => own.set(bars),
        () => own.set(undefined),
        () => axis.set(euros),
        () => axis.set(undefined),
      ]) {
        change()
        await rendered.fixture.whenStable()
        seen.push(valuesOf(rendered))
      }

      expect(seen).toEqual([
        ['380 kWh'],
        ['|||'],
        ['380 kWh'],
        ['€380.00'],
        ['380'],
      ])
    })
  })

  it('shows a template of your own in place of its box, with the items, the label, the datum and its index', async () => {
    const rendered = await render(`
      <mira-x-axis dataKey="hour" [height]="0" />
      <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
      <mira-line dataKey="usage" stroke="#3b82f6" />
      <mira-tooltip>
        <ng-template
          miraTooltipContent
          let-items
          let-label="label"
          let-datum="datum"
          let-index="index"
        >
          <p class="mine">{{ label }}|{{ index }}|{{ $any(datum).solar }}|@for (item of items; track item.dataKey) {{{ item.name }}={{ item.dataKey }}={{ item.value }}={{ item.color }};}</p>
        </ng-template>
      </mira-tooltip>
    `)

    await pointAt(rendered, 200, 50)

    const frame = shownTooltip(rendered)

    expect(frame.querySelector('.mira-tooltip')).toBeNull()
    expect(frame.querySelector('.mine')?.textContent?.trim()).toBe(
      '12|1|87|Solar=solar=87=#d97706;usage=usage=40=#3b82f6;',
    )
  })

  it('gives a template of your own the items as they are, each value as a number and as its text, and nothing more', async () => {
    let items: unknown = null
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="data" [width]="400" [height]="200">
          <mira-line dataKey="solar" />
          <mira-line dataKey="usage" [valueFormat]="kw" />
          <mira-tooltip>
            <ng-template miraTooltipContent let-items>{{ keep(items) }}</ng-template>
          </mira-tooltip>
        </mira-line-chart>
      `,
      {
        data: day,
        kw: (value: number) => `${value} kW`,
        keep: (given: unknown): string => {
          items = given

          return ''
        },
      },
    )

    await pointAt(rendered, 200, 50)

    expect(items).toEqual([
      {
        name: 'solar',
        dataKey: 'solar',
        value: 87,
        formattedValue: '87',
        color: 'var(--_mira-palette-color-1)',
      },
      {
        name: 'usage',
        dataKey: 'usage',
        value: 40,
        formattedValue: '40 kW',
        color: 'var(--_mira-palette-color-2)',
      },
    ])
  })

  describe('its box', () => {
    it("goes past the datum on its right, below the pointer, in the svg's px", async () => {
      const rendered = await render()

      await pointAt(rendered, 11, 50)

      const frame = shownTooltip(rendered)
      const place = placeOf(frame)
      const svg = rendered.svg.getBoundingClientRect()
      const box = frame.getBoundingClientRect()

      expect({ left: place.left, top: place.top }).toEqual({
        left: 10 + TOOLTIP_GAP,
        top: 50 + TOOLTIP_GAP,
      })
      // Placed from the svg's top left corner, in its px.
      expect(box.left - svg.left).toBeCloseTo(place.left, 1)
      expect(box.top - svg.top).toBeCloseTo(place.top, 1)
    })

    it("goes on the datum's left where it doesn't fit on its right", async () => {
      const rendered = await render()

      await pointAt(rendered, 379, 50)

      const place = placeOf(shownTooltip(rendered))

      expect(place.left).toBe(380 - TOOLTIP_GAP - place.width)
    })

    it("goes above the pointer where it doesn't fit below it", async () => {
      const rendered = await render()

      await pointAt(rendered, 195, 185)

      const place = placeOf(shownTooltip(rendered))

      expect(place.top).toBe(185 - TOOLTIP_GAP - place.height)
    })

    it("goes past the edges of the datum's band, in a chart with bands", async () => {
      // Five bands of 74px: the first runs from 10 to 84, the last from 306
      // to 380.
      const rendered = await renderChart(
        `
          <mira-bar-chart [data]="data" [width]="400" [height]="200">
            <mira-bar dataKey="solar" />
            <mira-tooltip />
          </mira-bar-chart>
        `,
        { data: [{ solar: 3 }, { solar: 8 }, {}, {}, { solar: 5 }] },
      )

      await pointAt(rendered, 47, 50)

      expect(placeOf(shownTooltip(rendered)).left).toBe(84 + TOOLTIP_GAP)

      await pointAt(rendered, 343, 50)

      const place = placeOf(shownTooltip(rendered))

      expect(place.left).toBe(306 - TOOLTIP_GAP - place.width)
    })

    describe('in a horizontal bar chart', () => {
      // A plot from 10 to 380 across and from 10 to 310 down: a band 100px
      // tall for each datum, the second from 110 to 210, the last from 210
      // to 310.
      function renderAcross(): Promise<RenderedChart> {
        return renderChart(
          `
            <mira-bar-chart horizontal [data]="data" [width]="400" [height]="320">
              <mira-bar dataKey="solar" />
              <mira-tooltip />
            </mira-bar-chart>
          `,
          { data: [{ solar: 3 }, { solar: 8 }, { solar: 5 }] },
        )
      }

      it("goes below the datum's band, and right of the pointer", async () => {
        const rendered = await renderAcross()

        await pointAt(rendered, 100, 150)

        const place = placeOf(shownTooltip(rendered))

        expect({ left: place.left, top: place.top }).toEqual({
          left: 100 + TOOLTIP_GAP,
          top: 210 + TOOLTIP_GAP,
        })
      })

      it("goes above the datum's band where it doesn't fit below it, and left of the pointer where it doesn't fit right of it", async () => {
        const rendered = await renderAcross()

        await pointAt(rendered, 370, 260)

        const place = placeOf(shownTooltip(rendered))

        expect({ left: place.left, top: place.top }).toEqual({
          left: 370 - TOOLTIP_GAP - place.width,
          top: 210 - TOOLTIP_GAP - place.height,
        })
      })

      it('follows the pointer left and right, and keeps what it goes beside as the pointer moves along the band', async () => {
        const rendered = await renderAcross()
        const source = rendered.fixture.debugElement
          .query((debug) => debug.componentInstance instanceof MiraBarChart)
          .injector.get(TooltipSource)

        await pointAt(rendered, 100, 150)

        const anchor = source.anchor()

        await pointAt(rendered, 100, 180)

        expect(source.anchor()).toBe(anchor)

        await pointAt(rendered, 150, 180)

        expect(placeOf(shownTooltip(rendered)).left).toBe(150 + TOOLTIP_GAP)
        expect(placeOf(shownTooltip(rendered)).top).toBe(210 + TOOLTIP_GAP)
      })
    })

    it('follows the pointer up and down, and stays put as it moves along the datum', async () => {
      const rendered = await render()

      await pointAt(rendered, 195, 50)

      const first = placeOf(shownTooltip(rendered))

      await pointAt(rendered, 195, 80)

      expect(placeOf(shownTooltip(rendered)).top).toBe(80 + TOOLTIP_GAP)

      await pointAt(rendered, 200, 80)

      expect(placeOf(shownTooltip(rendered)).left).toBe(first.left)
      expect(placeOf(shownTooltip(rendered)).top).toBe(80 + TOOLTIP_GAP)
    })

    // Where the box goes is worked out again only for a move up or down, or
    // to another datum: a move along the datum re-runs nothing.
    it('keeps what it goes beside as the pointer moves along the datum', async () => {
      const rendered = await render()
      const source = rendered.fixture.debugElement
        .query((debug) => debug.componentInstance instanceof MiraLineChart)
        .injector.get(TooltipSource)

      await pointAt(rendered, 195, 50)

      const anchor = source.anchor()

      await pointAt(rendered, 200, 50)

      expect(source.anchor()).toBe(anchor)

      await pointAt(rendered, 200, 60)

      expect(source.anchor()).not.toBe(anchor)
    })

    it('counts a box that fits exactly as fitting, on either side', async () => {
      const width = signal(173)
      const rendered = await renderBox(
        '<div [style.width.px]="width()" style="height: 20px"></div>',
        { width },
      )

      // 195 + 12 + 173 ends on the plot's right edge, at 380.
      await pointAt(rendered, 200, 50)

      expect(placeOf(shownTooltip(rendered)).left).toBe(195 + TOOLTIP_GAP)

      // 380 - 12 - 358 starts on its left edge, at 10.
      width.set(358)
      await nextFrame(rendered)
      await pointAt(rendered, 379, 50)

      expect(placeOf(shownTooltip(rendered)).left).toBe(10)
    })

    it('is pressed onto the plot, over the datum, where it fits on neither side', async () => {
      // A plot from 10 to 130 across, with the middle datum at 70.
      const rendered = await render(
        undefined,
        day,
        '',
        '[width]="150" [height]="200"',
      )

      await pointAt(rendered, 70, 50)

      const place = placeOf(shownTooltip(rendered))

      // Too wide for either side, not for the plot.
      expect(place.width).toBeGreaterThan(130 - (70 + TOOLTIP_GAP))
      expect(place.width).toBeGreaterThan(70 - TOOLTIP_GAP - 10)
      expect(place.width).toBeLessThanOrEqual(120)
      expect(place.left).toBe(130 - place.width)
    })

    it('is pressed onto the plot along y, where it fits neither below nor above the pointer', async () => {
      // A plot from 10 to 90 down; a box 45px tall at 60 fits on neither side.
      const rendered = await renderBox(
        '<div style="width: 50px; height: 45px"></div>',
        {},
        '[width]="400" [height]="100"',
      )

      await pointAt(rendered, 195, 60)

      expect(placeOf(shownTooltip(rendered)).top).toBe(90 - 45)
    })

    it('starts at the edge of a plot narrower than itself, and runs past it', async () => {
      // A plot from 10 to 130 across, in a chart 150px wide. The names have
      // spaces: a box that let the chart's edge squeeze it would break them.
      const rendered = await render(
        `
          <mira-x-axis dataKey="hour" [height]="0" />
          <mira-line dataKey="solar" name="Solar output in the afternoon" />
          <mira-line dataKey="usage" name="Usage across the whole grid" />
          <mira-tooltip />
        `,
        day,
        '',
        '[width]="150" [height]="200"',
      )

      await pointAt(rendered, 70, 50)

      const place = placeOf(shownTooltip(rendered))

      expect(place.left).toBe(10)
      // Past the edge of the chart: the box keeps the width of its names.
      expect(place.left + place.width).toBeGreaterThan(150)
    })

    it('goes where it does with HTML of your own written before it', async () => {
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <mira-line dataKey="solar" />
            <p style="height: 40px; margin: 0">A sunny day</p>
            <mira-tooltip />
          </mira-line-chart>
        `,
        { day: [{ solar: 1 }, { solar: 2 }] },
      )

      await pointAt(rendered, 20, 50)

      const frame = shownTooltip(rendered)
      const { left, top } = frame.getBoundingClientRect()
      const svg = rendered.svg.getBoundingClientRect()

      expect(left - svg.left).toBe(placeOf(frame).left)
      expect(top - svg.top).toBe(placeOf(frame).top)
    })

    // A finger's sideways drag would scroll it otherwise, not move the mark.
    it('widens nothing the chart is in as it runs past it', async () => {
      const rendered = await renderChart(
        `
          <div class="card" style="width: 120px; overflow: auto">
            <mira-line-chart [data]="day" [height]="200">
              <mira-line dataKey="solar" name="What the panels made" />
              <mira-tooltip />
            </mira-line-chart>
          </div>
        `,
        { day: [{ solar: 1 }, { solar: 2 }] },
      )
      const card: HTMLElement =
        rendered.fixture.nativeElement.querySelector('.card')

      await pointAt(rendered, 50, 50)

      expect(shownTooltip(rendered).offsetWidth).toBeGreaterThan(120)
      expect(card.scrollWidth).toBe(card.clientWidth)
    })

    it('is placed where it fits as it changes for another datum, before the page is painted', async () => {
      const rendered = await render(
        `
          <mira-line dataKey="solar" />
          <mira-line dataKey="usage" name="Usage across the grid" />
          <mira-tooltip />
        `,
        [{ solar: 3 }, { solar: 87 }, { solar: 40, usage: 60 }],
      )

      // One row at the middle datum; two, one of them longer, at the last.
      await pointAt(rendered, 200, 50)

      const narrow = shownTooltip(rendered).offsetWidth

      // No frame in between, so no ResizeObserver: a tick right away.
      dispatchPointer(rendered, 379, 50)
      TestBed.tick()

      const place = placeOf(shownTooltip(rendered))

      expect(place.width).toBeGreaterThan(narrow)
      expect(place.left).toBe(380 - TOOLTIP_GAP - place.width)
    })

    it('is placed where it fits as a template of your own comes or goes, before the page is painted', async () => {
      const own = signal(true)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="solar" name="Solar output" />
            <mira-tooltip>
              @if (own()) {
                <ng-template miraTooltipContent>
                  <div style="width: 50px; height: 20px"></div>
                </ng-template>
              }
            </mira-tooltip>
          </mira-line-chart>
        `,
        { data: day, own },
      )

      await pointAt(rendered, 379, 50)

      expect(placeOf(shownTooltip(rendered)).left).toBe(380 - TOOLTIP_GAP - 50)

      own.set(false)
      TestBed.tick()

      const place = placeOf(shownTooltip(rendered))

      expect(place.width).not.toBe(50)
      expect(place.left).toBe(380 - TOOLTIP_GAP - place.width)
    })

    it('is placed again when a template of your own changes its width', async () => {
      const width = signal(50)
      const rendered = await renderBox(
        '<div [style.width.px]="width()" style="height: 20px"></div>',
        { width },
      )

      // The last datum: the box goes on its left, so its width moves it.
      await pointAt(rendered, 379, 50)

      expect(placeOf(shownTooltip(rendered)).left).toBe(380 - TOOLTIP_GAP - 50)

      width.set(100)
      await nextFrame(rendered)

      expect(placeOf(shownTooltip(rendered)).left).toBe(380 - TOOLTIP_GAP - 100)
    })

    it('is placed again when it grows taller only', async () => {
      // One item at the first datum, two at the last; the box goes above the
      // pointer, so its height moves it.
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="solar" />
            <mira-line dataKey="usage" />
            <mira-tooltip>
              <ng-template miraTooltipContent let-items>
                <div style="width: 50px" [style.height.px]="items.length * 20"></div>
              </ng-template>
            </mira-tooltip>
          </mira-line-chart>
        `,
        { data: [{ solar: 3 }, { solar: 87 }, { solar: 40, usage: 60 }] },
      )

      await pointAt(rendered, 11, 185)

      expect(placeOf(shownTooltip(rendered)).top).toBe(185 - TOOLTIP_GAP - 20)

      await pointAt(rendered, 379, 185)

      expect(placeOf(shownTooltip(rendered)).top).toBe(185 - TOOLTIP_GAP - 40)
    })

    it("stays in the chart's own stacking, under what the page lays over the chart after it", async () => {
      // A positioned block of the page, written after the chart and pulled
      // up over its lower part, from 50 down. The box, from 42 down,
      // reaches under it.
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="data" [width]="400" [height]="200">
            <mira-line dataKey="solar" />
            <mira-tooltip>
              <ng-template miraTooltipContent>
                <div style="width: 100px; height: 50px; pointer-events: auto"></div>
              </ng-template>
            </mira-tooltip>
          </mira-line-chart>
          <div
            class="page"
            style="position: relative; margin-top: -150px; height: 150px"
          ></div>
        `,
        { data: day },
      )

      await pointAt(rendered, 11, 30)

      const box = shownTooltip(rendered).getBoundingClientRect()

      expect(
        document
          .elementFromPoint(box.left + 50, box.bottom - 5)
          ?.classList.contains('page'),
      ).toBeTrue()
    })

    it('lets the pointer through, to the chart under it', async () => {
      const rendered = await render()

      await pointAt(rendered, 11, 50)

      // A point under the box: the chart still tracks it.
      const { left, top } = placeOf(shownTooltip(rendered))

      await pointAt(rendered, left + 5, top + 5)

      expect(rendered.chart.pointer()).toEqual({ x: left + 5, y: top + 5 })
    })
  })

  describe('its colors and text', () => {
    it("takes the chart's color for its text, and 0.75rem for its size", async () => {
      // A root of 20px, around a chart in text of 10px: rem, not em or px.
      const root = document.documentElement

      root.style.fontSize = '20px'

      try {
        const rendered = await render(
          undefined,
          day,
          'color: rgb(1, 2, 3); font-size: 10px',
        )

        await pointAt(rendered, 200, 50)

        const box = styleOf(shownTooltip(rendered), '.mira-tooltip')

        expect(box.color).toBe('rgb(1, 2, 3)')
        expect(box.fontSize).toBe('15px')
      } finally {
        root.style.fontSize = ''
      }
    })

    it('takes its text size from --mira-font-size', async () => {
      const rendered = await render(undefined, day, '--mira-font-size: 20px')

      await pointAt(rendered, 200, 50)

      expect(styleOf(shownTooltip(rendered), '.mira-tooltip').fontSize).toBe(
        '20px',
      )
    })

    it("draws its box in the chart's background and its border in the grid's color by default", async () => {
      const rendered = await render(
        undefined,
        day,
        '--mira-background: rgb(1, 2, 3); --mira-grid-color: rgb(4, 5, 6)',
      )

      await pointAt(rendered, 200, 50)

      const box = styleOf(shownTooltip(rendered), '.mira-tooltip')

      expect(box.backgroundColor).toBe('rgb(1, 2, 3)')
      expect(box.borderTopColor).toBe('rgb(4, 5, 6)')
    })

    it('draws its box and its border in their own colors where they are set', async () => {
      const rendered = await render(
        undefined,
        day,
        '--mira-background: rgb(1, 2, 3); --mira-grid-color: rgb(4, 5, 6);' +
          ' --mira-tooltip-background: rgb(7, 8, 9);' +
          ' --mira-tooltip-border-color: rgb(10, 11, 12)',
      )

      await pointAt(rendered, 200, 50)

      const box = styleOf(shownTooltip(rendered), '.mira-tooltip')

      expect(box.backgroundColor).toBe('rgb(7, 8, 9)')
      expect(box.borderTopColor).toBe('rgb(10, 11, 12)')
    })

    for (const [scheme, border] of [
      ['light', 'rgb(204, 204, 204)'],
      ['dark', 'rgb(51, 51, 51)'],
    ]) {
      it(`draws its box in the page's background, and its border in the grid's color, on a ${scheme} page`, async () => {
        // What the browser paints a page in that scheme with.
        const page = document.createElement('div')

        page.style.cssText = `color-scheme: ${scheme}; background-color: Canvas`
        document.body.append(page)

        try {
          const rendered = await render(
            undefined,
            day,
            `color-scheme: ${scheme}`,
          )

          await pointAt(rendered, 200, 50)

          const box = styleOf(shownTooltip(rendered), '.mira-tooltip')

          expect(box.backgroundColor).toBe(
            getComputedStyle(page).backgroundColor,
          )
          expect(box.borderTopColor).toBe(border)
        } finally {
          page.remove()
        }
      })
    }

    it('lines its values up at their right edge, in figures of one width', async () => {
      const rendered = await render(
        `
          <mira-line dataKey="a" />
          <mira-line dataKey="b" />
          <mira-tooltip />
        `,
        [{ a: 1.5, b: 1234 }],
      )

      await pointAt(rendered, 195, 50)

      const values = Array.from(
        shownTooltip(rendered).querySelectorAll('.mira-tooltip-value'),
      )
      // Where each value's text ends: its cell spans the column either way.
      const [first, second] = values.map((value) => {
        const text = document.createRange()

        text.selectNodeContents(value)

        return text.getBoundingClientRect().right
      })

      expect(first).toBeCloseTo(second, 1)
      expect(getComputedStyle(values[0]).fontVariantNumeric).toBe(
        'tabular-nums',
      )
    })

    it('draws its swatches 0.75em across, and keeps their colors in forced colors and in print', async () => {
      const rendered = await render()

      await pointAt(rendered, 200, 50)

      const swatch = shownTooltip(rendered).querySelector(
        '.mira-tooltip-swatch',
      ) as HTMLElement
      const style = getComputedStyle(swatch)

      // 0.75em of 12px text.
      expect([swatch.offsetWidth, swatch.offsetHeight]).toEqual([9, 9])
      expect(style.forcedColorAdjust).toBe('none')
      expect(style.printColorAdjust).toBe('exact')
    })
  })
})
