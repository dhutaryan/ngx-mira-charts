import {
  ChangeDetectionStrategy,
  Component,
  type Signal,
  forwardRef,
  signal,
} from '@angular/core'
import { TestBed } from '@angular/core/testing'

import {
  type RenderedChart,
  nextFrame,
  pointAt,
  renderChart,
  styleOf,
} from '../../../spec-helpers/chart'
import { MiraChartLayer, MiraLayerContent } from '../chart-layer'
import { MiraSeries } from '../series'

// A series of your own that sets no legend icon: the legend marks it with a
// circle.
@Component({
  selector: 'app-dots',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => Dots) },
    { provide: MiraSeries, useExisting: forwardRef(() => Dots) },
  ],
  template: '<ng-template miraLayerContent />',
})
class Dots extends MiraSeries {
  override readonly ownColor = signal('#10b981')
  override readonly color: Signal<string> = this.ownColor
}

// The legend in the markup, the first one.
function legendOf({ fixture }: RenderedChart): HTMLElement {
  const legend = fixture.nativeElement.querySelector('mira-legend')

  if (!legend) throw new Error('There is no legend.')

  return legend
}

// What each item of the legend shows: its name, its icon and the icon's
// color, and whether its series is hidden.
function itemsOf(legend: HTMLElement): Array<{
  name: string | undefined
  icon: string | null | undefined
  color: string
  hidden: boolean
}> {
  return Array.from(legend.querySelectorAll('li'), (item) => {
    const icon = item.querySelector('.mira-legend-icon')

    return {
      name: item.querySelector('.mira-legend-name')?.textContent?.trim(),
      icon: icon?.getAttribute('data-icon'),
      color: icon ? getComputedStyle(icon).color : '',
      hidden: item.hasAttribute('data-hidden'),
    }
  })
}

// Clicks the middle of `element`, as the browser would: the click goes to
// whatever is on top there, and bubbles.
function clickOn(element: Element): void {
  const { left, top, width, height } = element.getBoundingClientRect()
  const x = left + width / 2
  const y = top + height / 2
  const target = document.elementFromPoint(x, y)

  if (!target) throw new Error(`(${x}, ${y}) is off the page.`)

  target.dispatchEvent(
    new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }),
  )
}

// The colors of the lines the svg draws, in order.
function lines(svg: SVGSVGElement): Array<string | null> {
  return Array.from(svg.querySelectorAll('.mira-line-curve'), (curve) =>
    curve.getAttribute('stroke'),
  )
}

describe('MiraLegend', () => {
  const day = [
    { solar: 3, usage: 10 },
    { solar: 87, usage: 40 },
    { solar: 40, usage: 60 },
  ]

  // Renders `content`, a legend among it, in a line chart of `day`, 400 by
  // 200 unless `size` says otherwise, in a div with `style`; the host
  // carries `fields`. The chart has no axes: its plot is the chart less a
  // margin of 10px, and 20px on the right, less the legend's room.
  function render(
    content = `
      <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
      <mira-line dataKey="usage" stroke="#3b82f6" />
      <mira-legend />
    `,
    { style = '', size = '[width]="400" [height]="200"', fields = {} } = {},
  ): Promise<RenderedChart> {
    return renderChart(
      `
        <div [style]="style">
          <mira-line-chart [data]="day" ${size}>
            ${content}
          </mira-line-chart>
        </div>
      `,
      { day, style, ...fields },
      [Dots],
    )
  }

  it('lists every series in the order written, with its icon in its color and its name', async () => {
    const rendered = await render(`
      <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
      <app-dots dataKey="usage" />
      <mira-line dataKey="usage" [hidden]="true" stroke="#3b82f6" />
      <mira-legend />
    `)

    expect(itemsOf(legendOf(rendered))).toEqual([
      { name: 'Solar', icon: 'line', color: 'rgb(217, 119, 6)', hidden: false },
      {
        name: 'usage',
        icon: 'circle',
        color: 'rgb(16, 185, 129)',
        hidden: false,
      },
      {
        name: 'usage',
        icon: 'line',
        color: 'rgb(102, 102, 102)',
        hidden: true,
      },
    ])
  })

  it('marks bars with a square', async () => {
    const rendered = await renderChart(
      `
        <mira-bar-chart [data]="day">
          <mira-bar dataKey="solar" fill="#d97706" />
          <mira-legend />
        </mira-bar-chart>
      `,
      { day },
    )

    expect(itemsOf(legendOf(rendered))[0].icon).toBe('square')
  })

  it("draws a circle, a square, and a stretch of line as thick as a line, in the series' colors", async () => {
    const rendered = await renderChart(
      `
        <mira-bar-chart [data]="day">
          <app-dots dataKey="solar" />
          <mira-bar dataKey="solar" />
          <mira-line dataKey="usage" />
          <mira-legend />
        </mira-bar-chart>
      `,
      { day },
      [Dots],
    )
    const [circle, square, line] = Array.from(
      legendOf(rendered).querySelectorAll('.mira-legend-icon'),
      (icon) => getComputedStyle(icon, '::before'),
    )

    expect([circle, square, line].map(({ content }) => content)).toEqual([
      '""',
      '""',
      '""',
    ])
    expect(
      [circle, square, line].map(({ backgroundColor }) => backgroundColor),
    ).toEqual(['rgb(16, 185, 129)', 'rgb(37, 125, 224)', 'rgb(244, 114, 48)'])
    expect(circle.borderRadius).toBe('50%')
    expect(square.borderRadius).toBe('1.5px')
    expect([line.width, line.height]).toEqual(['12px', '2px'])
    expect(line.borderRadius).toBe('0px')
  })

  it('puts the icon beside the name, on its first line', async () => {
    const rendered = await render()
    const item = legendOf(rendered).querySelector('li') as HTMLElement
    const icon = item
      .querySelector('.mira-legend-icon')
      ?.getBoundingClientRect()
    const name = item
      .querySelector('.mira-legend-name')
      ?.getBoundingClientRect()

    expect(icon?.top).toBeCloseTo(name?.top ?? -1, 0)
    expect(icon?.right).toBeLessThanOrEqual(name?.left ?? -1)
  })

  describe('in a chart', () => {
    for (const [position, rows] of [
      ['bottom', true],
      ['top', true],
      ['right', false],
      ['left', false],
    ] as const) {
      it(`sits along the ${position} of the svg, and the plot leaves it room there`, async () => {
        // The bottom is the default.
        const rendered = await render(`
          <mira-line dataKey="solar" />
          <mira-line dataKey="usage" />
          <mira-legend ${position === 'bottom' ? '' : `position="${position}"`} />
        `)
        const legend = legendOf(rendered)
        const box = legend.getBoundingClientRect()
        const [first, second] = Array.from(
          legend.querySelectorAll('li'),
          (item) => item.getBoundingClientRect(),
        )
        const svg = rendered.svg.getBoundingClientRect()
        const room = rows ? legend.offsetHeight : legend.offsetWidth
        const plot = rendered.chart.plot()

        expect(room).toBeGreaterThan(0)
        expect(legend.getAttribute('data-layout')).toBe(
          rows ? 'rows' : 'column',
        )
        expect(box[position] - svg[position]).toBeCloseTo(0, 1)
        expect(plot).toEqual({
          left: 10 + (position === 'left' ? room : 0),
          top: 10 + (position === 'top' ? room : 0),
          width: 370 - (rows ? 0 : room),
          height: 180 - (rows ? room : 0),
        })

        // Side by side in a row, or one under the other in a column.
        if (rows) expect(second.top).toBeCloseTo(first.top, 0)
        else expect(second.top).toBeGreaterThanOrEqual(first.bottom)
      })
    }

    for (const [position, padding] of [
      ['top', 'paddingTop'],
      ['bottom', 'paddingBottom'],
    ] as const) {
      it(`leaves 4px at the ${position} of the chart for a focus ring`, async () => {
        const rendered = await render(`
          <mira-line dataKey="solar" />
          <mira-legend position="${position}" toggleable />
        `)

        expect(styleOf(legendOf(rendered), '.mira-legend')[padding]).toBe('4px')
      })
    }

    it('is as wide as the svg along the bottom, and its items centered', async () => {
      const rendered = await render()
      const legend = legendOf(rendered)
      const svg = rendered.svg.getBoundingClientRect()
      const items = Array.from(legend.querySelectorAll('li'), (item) =>
        item.getBoundingClientRect(),
      )

      expect(legend.getBoundingClientRect().width).toBeCloseTo(svg.width, 1)
      expect(items[0].left - svg.left).toBeCloseTo(
        svg.right - items[items.length - 1].right,
        0,
      )
    })

    it('takes 40% of the width at most up a side, where a longer name wraps', async () => {
      const rendered = await render(`
        <mira-line
          dataKey="solar"
          name="The solar output of the panels on the roof, in kilowatts"
        />
        <mira-legend position="right" />
      `)
      const legend = legendOf(rendered)
      const name = legend.querySelector('.mira-legend-name') as HTMLElement
      // The lines of its text: the name itself is one box either way.
      const text = document.createRange()

      text.selectNodeContents(name)

      expect(legend.offsetWidth).toBeLessThanOrEqual(0.4 * 400)
      expect(text.getClientRects().length).toBeGreaterThan(1)
    })

    it('breaks a name of one long word, to keep it in the chart', async () => {
      const rendered = await render(`
        <mira-line
          dataKey="solar"
          name="Photovoltaicselfconsumptionofthewholehouseinkilowatthours"
        />
        <mira-legend position="right" />
      `)
      // Where its text ends: the legend's own box keeps to 40% either way.
      const text = document.createRange()

      text.selectNodeContents(
        legendOf(rendered).querySelector('.mira-legend-name') as Element,
      )

      expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(
        rendered.svg.getBoundingClientRect().right + 0.5,
      )
    })

    it('runs a row too wide for the chart off its end, not off both sides', async () => {
      const rendered = await render(`
        <mira-line dataKey="solar" />
        <mira-legend>
          <ng-template miraLegendItemContent>
            <span style="display: block; width: 500px">wide</span>
          </ng-template>
        </mira-legend>
      `)
      const item = legendOf(rendered).querySelector('li') as HTMLElement

      expect(item.getBoundingClientRect().left).toBeGreaterThanOrEqual(
        rendered.svg.getBoundingClientRect().left,
      )
    })

    it('keeps its rows 24px apart at least, center to center, in small text', async () => {
      const rendered = await render(
        `
          <mira-line dataKey="solar" />
          <mira-line dataKey="usage" />
          <mira-line dataKey="solar" />
          <mira-line dataKey="usage" />
          <mira-line dataKey="solar" />
          <mira-line dataKey="usage" />
          <mira-legend />
        `,
        {
          style: '--mira-font-size: 8px',
          size: '[width]="150" [height]="200"',
        },
      )
      const items = Array.from(
        legendOf(rendered).querySelectorAll('li'),
        (item) => item.getBoundingClientRect(),
      )
      const first = items[0]
      const below = items.find(({ top }) => top > first.bottom - 1)

      expect(below).toBeDefined()
      expect(
        (below?.top ?? 0) +
          (below?.height ?? 0) / 2 -
          (first.top + first.height / 2),
      ).toBeGreaterThanOrEqual(24 - 0.5)
    })

    it('puts its column in the middle of the chart, up a side', async () => {
      const rendered = await render(`
        <mira-line dataKey="solar" />
        <mira-line dataKey="usage" />
        <mira-legend position="right" />
      `)
      // Its items: a list stretched to the chart's height would be centered
      // with its items still at the top.
      const items = Array.from(
        legendOf(rendered).querySelectorAll('li'),
        (item) => item.getBoundingClientRect(),
      )
      const svg = rendered.svg.getBoundingClientRect()

      expect(items[0].top - svg.top).toBeCloseTo(
        svg.bottom - items[items.length - 1].bottom,
        0,
      )
    })

    it('starts a column taller than the chart at its top', async () => {
      const rendered = await render(
        `
          @for (key of keys; track key) {
            <mira-line [dataKey]="key" />
          }
          <mira-legend position="right" />
        `,
        {
          size: '[width]="400" [height]="100"',
          fields: { keys: Array.from({ length: 10 }, (_, i) => `series ${i}`) },
        },
      )
      const first = legendOf(rendered).querySelector('li') as HTMLElement

      expect(first.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        rendered.svg.getBoundingClientRect().top,
      )
    })

    it('moves its room to the side it moves to', async () => {
      const position = signal('bottom')
      const rendered = await render(
        `
          <mira-line dataKey="solar" />
          <mira-legend [position]="position()" />
        `,
        { fields: { position } },
      )

      position.set('right')
      await rendered.fixture.whenStable()

      const legend = legendOf(rendered)

      expect(rendered.chart.plot()).toEqual({
        left: 10,
        top: 10,
        width: 370 - legend.offsetWidth,
        height: 180,
      })
    })

    it('leaves the plot its room as it wraps onto more rows, before the page is painted', async () => {
      const more = signal(false)
      const rendered = await render(
        `
          <mira-line dataKey="solar" name="Solar output" />
          @if (more()) {
            <mira-line dataKey="usage" name="Usage of the grid" />
            <mira-line dataKey="solar" name="Solar output again" />
            <mira-line dataKey="usage" name="Usage of the grid again" />
          }
          <mira-legend />
        `,
        { size: '[width]="200" [height]="200"', fields: { more } },
      )
      const legend = legendOf(rendered)
      const before = legend.offsetHeight

      more.set(true)
      // No frame in between, so no ResizeObserver: a tick right away.
      TestBed.tick()

      expect(legend.offsetHeight).toBeGreaterThan(before)
      expect(rendered.chart.plot().height).toBe(180 - legend.offsetHeight)
    })

    it('leaves the plot its room as the chart narrows, before the page is painted', async () => {
      const width = signal(400)
      const rendered = await render(
        `
          <mira-line dataKey="solar" name="Solar output" />
          <mira-line dataKey="usage" name="Usage of the grid" />
          <mira-line dataKey="solar" name="Solar output again" />
          <mira-legend />
        `,
        { size: '[width]="width()" [height]="200"', fields: { width } },
      )
      const legend = legendOf(rendered)
      const before = legend.offsetHeight

      width.set(150)
      TestBed.tick()

      expect(legend.offsetHeight).toBeGreaterThan(before)
      expect(rendered.chart.plot().height).toBe(180 - legend.offsetHeight)
    })

    it('leaves the plot its room as a template of its own comes in, before the page is painted', async () => {
      const own = signal(false)
      const rendered = await render(
        `
          <mira-line dataKey="solar" />
          <mira-legend>
            @if (own()) {
              <ng-template miraLegendItemContent>
                <span style="display: block; height: 40px">tall</span>
              </ng-template>
            }
          </mira-legend>
        `,
        { fields: { own } },
      )
      const legend = legendOf(rendered)
      const before = legend.offsetHeight

      own.set(true)
      TestBed.tick()

      expect(legend.offsetHeight).toBeGreaterThan(before)
      expect(rendered.chart.plot().height).toBe(180 - legend.offsetHeight)
    })

    it('lists a series whose block binds its dataKey only after the legend reads it', async () => {
      // The legend's block is checked before the series' block, which binds
      // the series' dataKey only then: the legend lists it in the same pass.
      const shown = signal(false)
      const rendered = await render(
        `
          @if (shown()) {
            <mira-legend />
          }
          @if (shown()) {
            <mira-line [dataKey]="'solar'" />
          }
        `,
        { fields: { shown } },
      )

      shown.set(true)
      TestBed.tick()

      expect(itemsOf(legendOf(rendered)).map(({ name }) => name)).toEqual([
        'solar',
      ])
    })

    it('leaves the plot its room again as it changes size on its own', async () => {
      const height = signal(20)
      const rendered = await render(
        `
          <mira-line dataKey="solar" />
          <mira-legend>
            <ng-template miraLegendItemContent let-item>
              <span style="display: block" [style.height.px]="height()">
                {{ item.name }}
              </span>
            </ng-template>
          </mira-legend>
        `,
        { fields: { height } },
      )
      const legend = legendOf(rendered)

      height.set(60)
      await nextFrame(rendered)

      expect(legend.offsetHeight).toBeGreaterThan(60)
      expect(rendered.chart.plot().height).toBe(180 - legend.offsetHeight)
    })

    it("lies under the tooltip's box, even written after it", async () => {
      // A box as wide as the chart and taller than its plot, pressed onto the
      // plot and running past it, over the legend.
      const rendered = await render(
        `
          <mira-line dataKey="solar" />
          <mira-tooltip>
            <ng-template miraTooltipContent>
              <div
                class="box"
                style="width: 380px; height: 80px; pointer-events: auto"
              ></div>
            </ng-template>
          </mira-tooltip>
          <mira-legend toggleable />
        `,
        { size: '[width]="400" [height]="100"' },
      )

      await pointAt(rendered, 11, 30)

      const item = legendOf(rendered).querySelector('li') as HTMLElement
      const { left, top, width, height } = item.getBoundingClientRect()

      expect(
        document
          .elementFromPoint(left + width / 2, top + height / 2)
          ?.classList.contains('box'),
      ).toBeTrue()
    })
  })

  describe('toggleable', () => {
    it('hides a series on a click on its item, and shows it again', async () => {
      const rendered = await render(`
        <mira-line dataKey="solar" stroke="#d97706" />
        <mira-line dataKey="usage" stroke="#3b82f6" />
        <mira-legend toggleable />
      `)
      const [first] = Array.from(legendOf(rendered).querySelectorAll('button'))

      expect(first.getAttribute('aria-pressed')).toBe('true')

      clickOn(first)
      await rendered.fixture.whenStable()

      expect(rendered.chart.series()[0].hidden()).toBeTrue()
      expect(lines(rendered.svg)).toEqual(['#3b82f6'])
      expect(first.getAttribute('aria-pressed')).toBe('false')
      expect(itemsOf(legendOf(rendered))[0].hidden).toBeTrue()

      clickOn(first)
      await rendered.fixture.whenStable()

      expect(lines(rendered.svg)).toEqual(['#d97706', '#3b82f6'])
      expect(first.getAttribute('aria-pressed')).toBe('true')
    })

    it("hides the series in the app's state too, bound with [(hidden)]", async () => {
      const hidden = signal(false)
      const rendered = await render(
        `
          <mira-line dataKey="solar" [(hidden)]="hidden" />
          <mira-legend toggleable />
        `,
        { fields: { hidden } },
      )

      clickOn(legendOf(rendered).querySelector('button') as HTMLElement)
      await rendered.fixture.whenStable()

      expect(hidden()).toBeTrue()
    })

    it("grays a hidden series' item in its button too", async () => {
      const rendered = await render(`
        <mira-line dataKey="solar" [hidden]="true" />
        <mira-legend toggleable />
      `)

      expect(
        styleOf(legendOf(rendered), 'button .mira-legend-name').color,
      ).toBe('rgb(102, 102, 102)')
    })

    it('keeps the item of a hidden series in the list, to show it again', async () => {
      const rendered = await render(`
        <mira-line dataKey="solar" [hidden]="true" />
        <mira-legend toggleable />
      `)
      const item = legendOf(rendered).querySelector('li') as HTMLElement

      expect(item.hasAttribute('inert')).toBeFalse()
      expect(item.querySelector('button')?.getAttribute('aria-pressed')).toBe(
        'false',
      )
    })
  })

  describe('a list to read', () => {
    it('is a list with no buttons', async () => {
      const rendered = await render()

      expect(legendOf(rendered).querySelector('button')).toBeNull()
      expect(legendOf(rendered).querySelector('ul')?.getAttribute('role')).toBe(
        'list',
      )
    })

    it("leaves a hidden series' item out for screen readers and the keyboard", async () => {
      const rendered = await render(`
        <mira-line dataKey="solar" />
        <mira-line dataKey="usage" [hidden]="true" />
        <mira-legend />
      `)
      const [shown, hidden] = Array.from(
        legendOf(rendered).querySelectorAll('li'),
      )

      expect(shown.hasAttribute('inert')).toBeFalse()
      expect(hidden.hasAttribute('inert')).toBeTrue()
    })
  })

  describe("a hidden series' item", () => {
    it('is gray, its icon too, and its name struck through', async () => {
      const rendered = await render(`
        <mira-line dataKey="solar" [hidden]="true" stroke="#d97706" />
        <mira-legend />
      `)
      const item = legendOf(rendered).querySelector('li') as HTMLElement

      expect(getComputedStyle(item).color).toBe('rgb(102, 102, 102)')
      expect(itemsOf(legendOf(rendered))[0].color).toBe('rgb(102, 102, 102)')
      expect(styleOf(item, '.mira-legend-name').textDecorationLine).toBe(
        'line-through',
      )
    })

    it('takes --mira-legend-inactive-color', async () => {
      const rendered = await render(
        `
          <mira-line dataKey="solar" [hidden]="true" />
          <mira-legend />
        `,
        { style: '--mira-legend-inactive-color: rgb(1, 2, 3)' },
      )

      expect(
        getComputedStyle(legendOf(rendered).querySelector('li') as Element)
          .color,
      ).toBe('rgb(1, 2, 3)')
    })
  })

  it('shows a template of your own in each item, with the series as it lists it', async () => {
    const rendered = await render(`
      <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
      <mira-line dataKey="usage" [hidden]="true" stroke="#3b82f6" />
      <mira-legend toggleable>
        <ng-template miraLegendItemContent let-item>
          <span class="mine">{{ item.name }}|{{ item.color }}|{{ item.icon }}|{{ item.hidden }}</span>
        </ng-template>
      </mira-legend>
    `)
    const legend = legendOf(rendered)

    expect(legend.querySelector('.mira-legend-label')).toBeNull()
    expect(
      Array.from(legend.querySelectorAll('button .mine'), (mine) =>
        mine.textContent?.trim(),
      ),
    ).toEqual(['Solar|#d97706|line|false', 'usage|#3b82f6|line|true'])
  })

  describe('out of a chart', () => {
    it('lists the series of the chart it names, where the page puts it, and the chart leaves it no room', async () => {
      const rendered = await renderChart(
        `
          <header>
            <mira-legend [for]="chart" position="right" />
          </header>
          <mira-line-chart #chart [data]="day" [width]="400" [height]="200">
            <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
            <mira-line dataKey="usage" stroke="#3b82f6" />
          </mira-line-chart>
        `,
        { day },
      )
      const legend = legendOf(rendered)

      expect(itemsOf(legend).map(({ name }) => name)).toEqual([
        'Solar',
        'usage',
      ])
      expect(legend.hasAttribute('data-position')).toBeFalse()
      expect(legend.getAttribute('data-layout')).toBe('column')
      expect(getComputedStyle(legend).position).toBe('static')
      expect(rendered.chart.plot().height).toBe(180)
    })

    it("lists the series of the chart it names, over those of the chart it's in", async () => {
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="day">
            <mira-line dataKey="solar" name="In" />
            <mira-legend [for]="other" />
          </mira-line-chart>
          <mira-line-chart #other [data]="day">
            <mira-line dataKey="usage" name="Named" />
          </mira-line-chart>
        `,
        { day },
      )

      expect(itemsOf(legendOf(rendered)).map(({ name }) => name)).toEqual([
        'Named',
      ])
    })

    it("takes the palette's colors from an element around it and the chart", async () => {
      const rendered = await renderChart(
        `
          <div style="--mira-palette-color-1: rgb(1, 2, 3)">
            <header>
              <mira-legend [for]="chart" />
            </header>
            <mira-line-chart #chart [data]="day" [width]="400" [height]="200">
              <mira-line dataKey="solar" />
            </mira-line-chart>
          </div>
        `,
        { day },
      )

      expect(styleOf(rendered.svg, 'path.mira-line-curve').stroke).toBe(
        'rgb(1, 2, 3)',
      )
      expect(itemsOf(legendOf(rendered))[0].color).toBe('rgb(1, 2, 3)')
    })

    it('lists nothing without a chart to name', async () => {
      const rendered = await renderChart(
        `
          <mira-legend [for]="undefined" />
          <mira-line-chart [data]="day">
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { day },
      )

      expect(legendOf(rendered).querySelectorAll('li').length).toBe(0)
    })
  })

  describe('its text and icons', () => {
    it("takes the chart's color for its text, and 0.75rem for its size", async () => {
      // A root of 20px, around a chart in text of 10px: rem, not em or px.
      const root = document.documentElement

      root.style.fontSize = '20px'

      try {
        const rendered = await render(undefined, {
          style: 'color: rgb(1, 2, 3); font-size: 10px',
        })
        const list = styleOf(legendOf(rendered), '.mira-legend')

        expect(list.color).toBe('rgb(1, 2, 3)')
        expect(list.fontSize).toBe('15px')
      } finally {
        root.style.fontSize = ''
      }
    })

    it('takes its text size from --mira-font-size', async () => {
      const rendered = await render(undefined, {
        style: '--mira-font-size: 20px',
      })

      expect(styleOf(legendOf(rendered), '.mira-legend').fontSize).toBe('20px')
    })

    it('keeps its icons in their colors in forced colors and in print', async () => {
      const rendered = await render()
      const icon = styleOf(legendOf(rendered), '.mira-legend-icon')

      expect(icon.forcedColorAdjust).toBe('none')
      expect(icon.printColorAdjust).toBe('exact')
    })
  })
})
