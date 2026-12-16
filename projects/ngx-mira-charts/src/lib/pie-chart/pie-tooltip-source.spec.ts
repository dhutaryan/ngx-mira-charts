import { LOCALE_ID, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'

import {
  type RenderedPieChart,
  TOOLTIP_GAP,
  aroundPie,
  leave,
  placeOf,
  pointAt,
  renderPieChart,
  shownTooltip,
  tooltipFrameOf,
} from '../../spec-helpers/chart'
import { TooltipSource } from '../core/tooltip-source'
import { MiraPieChart } from './pie-chart'

// A home's energy over two years, in kWh, by what it went to.
const uses = [
  { use: 'Heating', kwh: 3200, last: 3900 },
  { use: 'Car', kwh: 2100, last: 0 },
  { use: 'Cooking', kwh: 600, last: 650 },
]

// The title of the tooltip's own box, and its rows as "name value", each
// with the color of its swatch.
function contentOf(frame: HTMLElement): {
  label: string | undefined
  rows: string[]
  colors: string[]
} {
  const cells = Array.from(
    frame.querySelectorAll('.mira-tooltip > span'),
  ) as HTMLElement[]
  const rows = []
  const colors = []

  for (let i = 0; i < cells.length; i += 3) {
    rows.push(
      `${cells[i + 1].textContent?.trim()} ${cells[i + 2].textContent?.trim()}`,
    )
    colors.push(getComputedStyle(cells[i]).backgroundColor)
  }

  return {
    label: frame.querySelector('.mira-tooltip-label')?.textContent?.trim(),
    rows,
    colors,
  }
}

describe('MiraTooltip in a pie chart', () => {
  const kwh = (value: number): string => `${value} kWh`

  // Two rings in a chart 220px square, with `inner` and `outer`, the
  // attributes of each pie, and a tooltip. The host carries `fields` for them.
  function render(
    inner = 'name="Last year"',
    outer = 'name="This year"',
    fields: object = {},
  ): Promise<RenderedPieChart> {
    return renderPieChart(
      `
        <mira-pie-chart [data]="uses" nameKey="use" [width]="220" [height]="220">
          <mira-pie dataKey="last" outerRadius="40%" ${inner} />
          <mira-pie dataKey="kwh" innerRadius="60%" ${outer} />
          <mira-tooltip />
        </mira-pie-chart>
      `,
      { uses, ...fields },
    )
  }

  it('shows the name of the slice under the pointer, then its value in each pie with a slice for it', async () => {
    const rendered = await render()

    await pointAt(rendered, ...aroundPie(30, 80))

    expect(contentOf(shownTooltip(rendered))).toEqual(
      jasmine.objectContaining({
        label: 'Heating',
        rows: ['Last year 3,900', 'This year 3,200'],
      }),
    )
  })

  it('leaves out a pie without a slice for the datum', async () => {
    const rendered = await render()

    // Car, in the outer ring: it had none last year.
    await pointAt(rendered, ...aroundPie(200, 80))

    expect(contentOf(shownTooltip(rendered))).toEqual(
      jasmine.objectContaining({ label: 'Car', rows: ['This year 2,100'] }),
    )
  })

  it('calls a pie by its dataKey without a name', async () => {
    const rendered = await render('', '')

    await pointAt(rendered, ...aroundPie(30, 80))

    expect(contentOf(shownTooltip(rendered)).rows).toEqual([
      'last 3,900',
      'kwh 3,200',
    ])
  })

  it("writes the values in the app's locale, small ones with digits of their own", async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_ID, useValue: 'de' }],
    })

    const rendered = await renderPieChart(
      `
        <mira-pie-chart [data]="data" [width]="220" [height]="220">
          <mira-pie dataKey="kwh" outerRadius="40%" />
          <mira-pie dataKey="share" innerRadius="60%" />
          <mira-tooltip />
        </mira-pie-chart>
      `,
      { data: [{ kwh: 1234.5678, share: 0.00041234 }] },
    )

    await pointAt(rendered, ...aroundPie(30, 80))

    expect(contentOf(shownTooltip(rendered)).rows).toEqual([
      'kwh 1.234,568',
      'share 0,000412',
    ])
  })

  it('writes the values of a pie as its valueFormat does, and those of a pie without one as numbers', async () => {
    const rendered = await render(
      'name="Last year" [valueFormat]="kwh"',
      'name="This year"',
      { kwh },
    )

    await pointAt(rendered, ...aroundPie(30, 80))

    expect(contentOf(shownTooltip(rendered)).rows).toEqual([
      'Last year 3900 kWh',
      'This year 3,200',
    ])
  })

  it('gives the valueFormat the value as it is in the data, and nothing else, nor anything for a pie without a slice', async () => {
    const format = jasmine.createSpy('format').and.returnValue('text')
    const rendered = await renderPieChart(
      `
        <mira-pie-chart [data]="data" [width]="220" [height]="220">
          <mira-pie dataKey="kwh" [valueFormat]="format" />
          <mira-pie dataKey="last" [valueFormat]="format" />
          <mira-tooltip />
        </mira-pie-chart>
      `,
      { data: [{ kwh: 1234.56789 }], format },
    )

    await pointAt(rendered, ...aroundPie(30, 80))

    expect(contentOf(shownTooltip(rendered)).rows).toEqual(['kwh text'])
    expect(format.calls.allArgs()).toEqual([[1234.56789]])
  })

  it('follows the valueFormat of a pie as it comes and goes', async () => {
    const format = signal<typeof kwh | undefined>(undefined)
    const rendered = await render(undefined, '[valueFormat]="format()"', {
      format,
    })

    await pointAt(rendered, ...aroundPie(30, 80))

    const seen = [contentOf(shownTooltip(rendered)).rows[1]]

    for (const next of [kwh, undefined]) {
      format.set(next)
      await rendered.fixture.whenStable()
      seen.push(contentOf(shownTooltip(rendered)).rows[1])
    }

    expect(seen).toEqual(['kwh 3,200', 'kwh 3200 kWh', 'kwh 3,200'])
  })

  it("marks each row in the datum's color", async () => {
    const rendered = await render()

    // Cooking, the third, in both rings.
    await pointAt(rendered, ...aroundPie(340, 80))

    expect(contentOf(shownTooltip(rendered)).colors).toEqual([
      'rgb(0, 184, 148)',
      'rgb(0, 184, 148)',
    ])
  })

  it('goes once the pointer leaves, and shows nothing over the hole or between the rings', async () => {
    const rendered = await render()

    await pointAt(rendered, ...aroundPie(30, 80))
    await leave(rendered)

    expect(tooltipFrameOf(rendered)).toBeNull()

    await pointAt(rendered, ...aroundPie(30, 50))

    expect(tooltipFrameOf(rendered)).toBeNull()
  })

  describe('its box', () => {
    // A box 50px wide and 20px tall, for a tooltip over a pie of `data` in a
    // chart with `size`, the pie with `radii`; and where it is once the
    // pointer is at `x`,`y`.
    async function placeAt(
      size: string,
      data: object[],
      x: number,
      y: number,
      radii = '',
    ): Promise<{ left: number; top: number }> {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="data" ${size}>
            <mira-pie dataKey="kwh" ${radii} />
            <mira-tooltip>
              <ng-template miraTooltipContent>
                <div style="width: 50px; height: 20px"></div>
              </ng-template>
            </mira-tooltip>
          </mira-pie-chart>
        `,
        { data },
      )

      await pointAt(rendered, x, y)

      const { left, top } = placeOf(shownTooltip(rendered))

      return { left, top }
    }

    // Four quarters, from 12 o'clock round.
    const quarters = [{ kwh: 1 }, { kwh: 1 }, { kwh: 1 }, { kwh: 1 }]

    // In a chart 600 by 400 the pie is 190px across from its middle, at
    // 300,200, and its slices move out 6px: the box keeps 196 + 12px from it.
    it('goes beside the pie on the right of a slice on its right, above the edge level with the middle of a slice in its upper half', async () => {
      const place = await placeAt(
        '[width]="600" [height]="400"',
        quarters,
        300 + 70,
        200 - 70,
      )

      expect(place.left).toBe(300 + 196 + TOOLTIP_GAP)
      expect(place.top).toBeCloseTo(
        200 - 196 * Math.SQRT1_2 - TOOLTIP_GAP - 20,
        3,
      )
    })

    it('keeps clear of the pie as it reaches, not of the room around it', async () => {
      // Half the room's radius: 95px across from its middle, and 101 with the
      // slices moved out.
      const place = await placeAt(
        '[width]="600" [height]="400"',
        quarters,
        300 + 40,
        200 - 40,
        'outerRadius="50%"',
      )

      expect(place.left).toBe(300 + 101 + TOOLTIP_GAP)
      expect(place.top).toBeCloseTo(
        200 - 101 * Math.SQRT1_2 - TOOLTIP_GAP - 20,
        3,
      )
    })

    it('keeps clear of the ring that reaches farthest, over a slice of a ring inside it', async () => {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="600" [height]="400">
            <mira-pie dataKey="kwh" outerRadius="40%" />
            <mira-pie dataKey="kwh" innerRadius="60%" outerRadius="80%" />
            <mira-tooltip>
              <ng-template miraTooltipContent>
                <div style="width: 50px; height: 20px"></div>
              </ng-template>
            </mira-tooltip>
          </mira-pie-chart>
        `,
        { data: quarters },
      )

      // In the inner pie, 76px across, under the outer ring, 152px across.
      await pointAt(rendered, 300 + 40, 200 - 40)

      expect(placeOf(shownTooltip(rendered)).left).toBe(
        300 + 152 + 6 + TOOLTIP_GAP,
      )
    })

    it('goes beside the pie on the left of a slice on its left, below the edge level with the middle of a slice in its lower half', async () => {
      const place = await placeAt(
        '[width]="600" [height]="400"',
        quarters,
        300 - 70,
        200 + 70,
      )

      expect(place.left).toBe(300 - 196 - TOOLTIP_GAP - 50)
      expect(place.top).toBeCloseTo(200 + 196 * Math.SQRT1_2 + TOOLTIP_GAP, 3)
    })

    it('counts a slice at 6 o’clock as on the right', async () => {
      // From 3 o'clock to 9: its middle is at 6, the edge 196px below 200.
      const place = await placeAt(
        '[width]="600" [height]="400"',
        [{ kwh: 1 }, { kwh: 2 }, { kwh: 1 }],
        300,
        200 + 70,
      )

      expect(place.left).toBe(300 + 196 + TOOLTIP_GAP)
      expect(place.top).toBeCloseTo(200 + 196 - TOOLTIP_GAP - 20, 3)
    })

    it('counts a slice at 3 o’clock as in the lower half', async () => {
      const place = await placeAt(
        '[width]="600" [height]="400"',
        [{ kwh: 1 }, { kwh: 1 }],
        300 + 70,
        200,
      )

      expect(place.top).toBeCloseTo(200 + TOOLTIP_GAP, 3)
    })

    it('goes below the edge where it does not fit above it', async () => {
      // The pie is 50px across from 300,60: the edge level with the first
      // quarter's middle is 56 * 0.707 above the middle.
      const place = await placeAt(
        '[width]="600" [height]="120"',
        quarters,
        300 + 20,
        60 - 20,
      )

      expect(place.top).toBeCloseTo(60 - 56 * Math.SQRT1_2 + TOOLTIP_GAP, 3)
    })

    // In a chart 220px square the pie fills the room: no box fits beside it.
    it('is pressed onto the plot on the right for a slice on the right', async () => {
      const place = await placeAt(
        '[width]="220" [height]="220"',
        [{ kwh: 1 }, { kwh: 1 }],
        160,
        110,
      )

      expect(place.left).toBe(210 - 50)
    })

    it('is pressed onto the plot on the left for a slice on the left', async () => {
      const place = await placeAt(
        '[width]="220" [height]="220"',
        [{ kwh: 1 }, { kwh: 1 }],
        60,
        110,
      )

      expect(place.left).toBe(10)
    })

    // The pie is 150px across from its middle, in a chart with room for 100:
    // level with the middle of a slice by 12 or 6 o'clock, its edge is off the
    // chart.
    for (const [side, y, top] of [
      ['top', 60, 10],
      ['bottom', 160, 210 - 20],
    ] as const) {
      it(`is pressed onto the ${side} of the plot where a pie bigger than it runs past it there`, async () => {
        const place = await placeAt(
          '[width]="220" [height]="220"',
          [...quarters, ...quarters],
          125,
          y,
          'outerRadius="150"',
        )

        expect(place).toEqual({ left: 210 - 50, top })
      })
    }

    it('stays on the room the margin leaves, not the whole chart', async () => {
      // The room runs from 10 to 300 across: the pie is 100px across from
      // 155, and the box would fit on its right in the chart, not the room.
      const place = await placeAt(
        '[width]="600" [height]="220" [margin]="{ right: 300 }"',
        [{ kwh: 1 }, { kwh: 1 }],
        200,
        110,
      )

      expect(place.left).toBe(300 - 50)
    })

    it('stays put as the pointer moves about the slice', async () => {
      const rendered = await render()

      await pointAt(rendered, ...aroundPie(30, 80))

      const first = placeOf(shownTooltip(rendered))

      await pointAt(rendered, ...aroundPie(60, 90))

      expect(placeOf(shownTooltip(rendered))).toEqual(first)
    })
  })

  it('shows the same as the pointer goes to the same datum in another ring', async () => {
    const rendered = await render()
    const source = rendered.fixture.debugElement
      .query((debug) => debug.componentInstance instanceof MiraPieChart)
      .injector.get(TooltipSource)

    await pointAt(rendered, ...aroundPie(30, 80))

    const content = source.content()

    await pointAt(rendered, ...aroundPie(30, 20))

    expect(source.content()).toBe(content)
  })

  it('gives a template of your own the name as its label, the items, the datum and its index', async () => {
    const rendered = await renderPieChart(
      `
        <mira-pie-chart [data]="uses" nameKey="use" [width]="220" [height]="220">
          <mira-pie dataKey="kwh" name="This year" />
          <mira-tooltip>
            <ng-template
              miraTooltipContent
              let-items
              let-label="label"
              let-datum="datum"
              let-index="index"
            >
              <p class="mine">
                {{ label }} {{ index }} {{ $any(datum).last }}
                @for (item of items; track item.dataKey) {
                  {{ item.name }}={{ item.value }} {{ item.dataKey }}
                }
              </p>
            </ng-template>
          </mira-tooltip>
        </mira-pie-chart>
      `,
      { uses },
    )

    // Car, the second.
    await pointAt(rendered, ...aroundPie(200, 50))

    expect(
      shownTooltip(rendered)
        .querySelector('.mine')
        ?.textContent?.replace(/\s+/g, ' '),
    ).toBe(' Car 1 0 This year=2100 kwh ')
  })
})
