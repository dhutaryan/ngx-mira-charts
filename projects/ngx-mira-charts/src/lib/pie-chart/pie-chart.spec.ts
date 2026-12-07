import {
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  input,
  signal,
} from '@angular/core'

import {
  type RenderedPieChart,
  aroundPie,
  chartElementOf,
  leave,
  moveTo,
  nextFrame,
  pointAt,
  renderPieChart,
} from '../../spec-helpers/chart'
import {
  MiraChartLayer,
  MiraLayerContent,
  MiraTopLayerContent,
} from '../core/chart-layer'

// A mark of your own: a circle, and a smaller one in the top layer, each
// with the mark's name, so a spec can tell where each one is drawn.
@Component({
  selector: 'app-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent, MiraTopLayerContent],
  providers: [{ provide: MiraChartLayer, useExisting: forwardRef(() => Mark) }],
  template: `
    <ng-template miraLayerContent>
      <svg:circle class="app-mark" r="10" [attr.data-name]="name()" />
    </ng-template>
    <ng-template miraTopLayerContent>
      <svg:circle
        class="app-mark"
        r="5"
        [attr.data-name]="name() + ' on top'"
      />
    </ng-template>
  `,
})
class Mark extends MiraChartLayer {
  readonly name = input.required<string>()
}

// The svg's width and height, as it draws at them.
function sizeOf(svg: SVGSVGElement): [string | null, string | null] {
  return [svg.getAttribute('width'), svg.getAttribute('height')]
}

// What the svg draws, outlet by outlet, in their order: the names of the
// marks in each, or '' for one with none.
function outletsOf(svg: SVGSVGElement): string[] {
  return Array.from(svg.children, (outlet) =>
    Array.from(outlet.querySelectorAll('.app-mark'), (mark) =>
      mark.getAttribute('data-name'),
    ).join(),
  )
}

// What it has as a chart, it takes from MiraChart, as the line chart does,
// whose specs go through it all: these show that it takes it.
// The theme's colors of the palette at these places, from 1.
function themeColors(...slots: number[]): string[] {
  return slots.map((slot) => `var(--_mira-palette-color-${slot})`)
}

describe('MiraPieChart', () => {
  it('draws at its width and height', async () => {
    const { svg } = await renderPieChart(
      '<mira-pie-chart [width]="400" [height]="200" />',
    )

    expect(sizeOf(svg)).toEqual(['400', '200'])
    expect(svg.getAttribute('viewBox')).toBe('0 0 400 200')
  })

  it('is as big as its container without them', async () => {
    const { svg } = await renderPieChart(`
      <div style="width: 320px; height: 160px">
        <mira-pie-chart />
      </div>
    `)

    expect(sizeOf(svg)).toEqual(['320', '160'])
  })

  it('lays its content over its svg, clear for the pointer', async () => {
    const { fixture, svg } = await renderPieChart(
      '<mira-pie-chart [width]="400" [height]="200" />',
    )
    const overlay = (fixture.nativeElement as HTMLElement).querySelector(
      '.mira-chart-overlay',
    )

    if (!overlay) throw new Error('no overlay')

    const over = overlay.getBoundingClientRect()
    const under = svg.getBoundingClientRect()

    expect([over.left, over.top, over.width, over.height]).toEqual([
      under.left,
      under.top,
      under.width,
      under.height,
    ])
    expect(getComputedStyle(overlay).pointerEvents).toBe('none')
  })

  it('names its svg with ariaLabel, for screen readers', async () => {
    const { svg } = await renderPieChart(
      '<mira-pie-chart ariaLabel="What the energy went to" />',
    )

    expect(svg.getAttribute('role')).toBe('img')
    expect(svg.getAttribute('aria-label')).toBe('What the energy went to')
  })

  describe('room', () => {
    it('puts its pies in the middle of the room its margin leaves, 10px on every side, as big as fits', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [width]="400" [height]="200" />',
      )

      expect(chart.center()).toEqual({ x: 200, y: 100 })
      expect(chart.radius()).toBe(90)
    })

    it('takes the sides of the margin it is given, and the others by default', async () => {
      const { chart } = await renderPieChart(
        `
          <mira-pie-chart
            [width]="400"
            [height]="200"
            [margin]="{ left: 50, top: 30 }"
          />
        `,
      )

      expect(chart.plot()).toEqual({
        left: 50,
        top: 30,
        width: 340,
        height: 160,
      })
      expect(chart.center()).toEqual({ x: 220, y: 110 })
      expect(chart.radius()).toBe(80)
    })

    it('fits the narrower side of the room, across as well as down', async () => {
      const { chart } = await renderPieChart(
        `
          <mira-pie-chart
            [width]="200"
            [height]="400"
            [margin]="{ right: 50 }"
          />
        `,
      )

      expect(chart.center()).toEqual({ x: 80, y: 200 })
      expect(chart.radius()).toBe(70)
    })

    it('has no radius left in a chart smaller than its margin', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [width]="15" [height]="40" />',
      )

      expect(chart.radius()).toBe(0)
    })

    it('has no room left down in a chart shorter than its margin', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [width]="40" [height]="15" />',
      )

      expect(chart.plot()).toEqual({ left: 10, top: 10, width: 20, height: 0 })
      expect(chart.radius()).toBe(0)
    })
  })

  describe('names', () => {
    const uses = [{ use: 'Heating' }, { use: 'Car' }, { use: 'Cooking' }]

    it('are the values under nameKey', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [data]="uses" nameKey="use" />',
        { uses },
      )

      expect(chart.names()).toEqual(['Heating', 'Car', 'Cooking'])
    })

    it('are the indexes without nameKey', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [data]="uses" />',
        { uses },
      )

      expect(chart.names()).toEqual(['0', '1', '2'])
    })

    it('read a number as text, zero too, and name a datum with none by its index', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [data]="years" nameKey="year" />',
        {
          years: [
            { year: 2024 },
            { year: 0 },
            { year: null },
            {},
            { year: '' },
          ],
        },
      )

      expect(chart.names()).toEqual(['2024', '0', '2', '3', '4'])
    })

    it('stay the same, as does the palette, as only the values change', async () => {
      const uses = signal<readonly object[]>([
        { use: 'Heating', kwh: 1 },
        { use: 'Car', kwh: 2 },
      ])
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="uses()" nameKey="use">
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        `,
        { uses },
      )
      const { chart } = rendered
      const names = chart.names()
      const palette = chart.palette()

      uses.set([
        { use: 'Heating', kwh: 3 },
        { use: 'Car', kwh: 4 },
      ])
      await nextFrame(rendered)

      expect(chart.names()).toBe(names)
      expect(chart.palette()).toBe(palette)
    })
  })

  describe('palette', () => {
    it('gives the names their colors in the order of the data', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [data]="uses" nameKey="use" />',
        { uses: [{ use: 'Heating' }, { use: 'Car' }, { use: 'Cooking' }] },
      )

      expect(Array.from(chart.palette())).toEqual([
        ['Heating', themeColors(1)[0]],
        ['Car', themeColors(2)[0]],
        ['Cooking', themeColors(3)[0]],
      ])
    })

    // Drawn by a pie, as the colors are: they keep to what it drew.
    it('keeps the colors as names leave the data, and gives the next to come the first color no name has', async () => {
      const uses = signal<readonly object[]>([
        { use: 'Heating', kwh: 1 },
        { use: 'Car', kwh: 1 },
        { use: 'Cooking', kwh: 1 },
      ])
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="uses()" nameKey="use">
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        `,
        { uses },
      )
      const { chart } = rendered

      uses.set([
        { use: 'Car', kwh: 1 },
        { use: 'Cooking', kwh: 1 },
      ])
      await nextFrame(rendered)

      expect(Array.from(chart.palette().values())).toEqual(themeColors(2, 3))

      uses.set([
        { use: 'Car', kwh: 1 },
        { use: 'Cooking', kwh: 1 },
        { use: 'Washing', kwh: 1 },
      ])
      await nextFrame(rendered)

      expect(Array.from(chart.palette())).toEqual([
        ['Car', themeColors(2)[0]],
        ['Cooking', themeColors(3)[0]],
        ['Washing', themeColors(1)[0]],
      ])
    })

    it('gives the data a color each under a nameKey they do not have', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [data]="uses" nameKey="Use" />',
        { uses: [{ use: 'Heating' }, { use: 'Car' }, { use: 'Cooking' }] },
      )

      expect(Array.from(chart.palette().values())).toEqual(themeColors(1, 2, 3))
    })

    it('gives data with the same name one color', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [data]="uses" nameKey="use" />',
        { uses: [{ use: 'Car' }, { use: 'Heating' }, { use: 'Car' }] },
      )

      expect(Array.from(chart.palette())).toEqual([
        ['Car', themeColors(1)[0]],
        ['Heating', themeColors(2)[0]],
      ])
    })
  })

  describe('colors', () => {
    it("are the palette's, by name, without colorKey", async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [data]="uses" nameKey="use" />',
        {
          uses: [
            { use: 'Heating', color: 'red' },
            { use: 'Car' },
            { use: 'Car' },
          ],
        },
      )

      expect(chart.colors()).toEqual(themeColors(1, 2, 2))
    })

    it('are the data’s own under colorKey, whose names take no color from the palette', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [data]="uses" nameKey="use" colorKey="color" />',
        {
          uses: [
            { use: 'Heating', color: '#d97706' },
            { use: 'Car' },
            { use: 'Cooking', color: 'red' },
            { use: 'Washing' },
          ],
        },
      )

      expect(chart.colors()).toEqual([
        '#d97706',
        ...themeColors(1),
        'red',
        ...themeColors(2),
      ])
      expect(Array.from(chart.palette().keys())).toEqual(['Car', 'Washing'])
    })

    it('take no color of their own from a value that is not text, or blank', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [data]="uses" colorKey="color" />',
        {
          uses: [
            { color: 42 },
            { color: '' },
            { color: '  ' },
            { color: null },
            {},
          ],
        },
      )

      expect(chart.colors()).toEqual(themeColors(1, 2, 3, 4, 5))
    })

    it('give every datum of a name the color of its own the first of them has', async () => {
      const { chart } = await renderPieChart(
        '<mira-pie-chart [data]="uses" nameKey="use" colorKey="color" />',
        {
          uses: [
            { use: 'Car', color: 'red' },
            { use: 'Car' },
            { use: 'Car', color: 'blue' },
            { use: 'Bus' },
          ],
        },
      )

      expect(chart.colors()).toEqual(['red', 'red', 'red', ...themeColors(1)])
      expect(Array.from(chart.palette().keys())).toEqual(['Bus'])
    })

    it('follow colorKey as it changes', async () => {
      const key = signal<string | undefined>('color')
      const rendered = await renderPieChart(
        '<mira-pie-chart [data]="uses" [colorKey]="key()" />',
        { key, uses: [{ color: 'red' }, {}] },
      )

      expect(rendered.chart.colors()).toEqual(['red', ...themeColors(1)])

      // The first name comes to the palette as a new one, and takes the
      // first color no name has.
      key.set(undefined)
      await nextFrame(rendered)

      expect(rendered.chart.colors()).toEqual(themeColors(2, 1))

      key.set('color')
      await nextFrame(rendered)

      expect(rendered.chart.colors()).toEqual(['red', ...themeColors(1)])
    })

    it('free a name’s palette color as its datum takes one of its own, and give it the first free one as it gives it up', async () => {
      const uses = signal<readonly object[]>([
        { use: 'Heating', kwh: 1 },
        { use: 'Car', kwh: 1 },
        { use: 'Cooking', kwh: 1 },
      ])
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="uses()" nameKey="use" colorKey="color">
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        `,
        { uses },
      )
      const { chart } = rendered

      uses.set([
        { use: 'Heating', kwh: 1 },
        { use: 'Car', kwh: 1, color: '#000' },
        { use: 'Cooking', kwh: 1 },
      ])
      await nextFrame(rendered)

      expect(chart.colors()).toEqual([
        ...themeColors(1),
        '#000',
        ...themeColors(3),
      ])

      uses.set([
        { use: 'Heating', kwh: 1 },
        { use: 'Car', kwh: 1 },
        { use: 'Cooking', kwh: 1 },
      ])
      await nextFrame(rendered)

      expect(chart.colors()).toEqual(themeColors(1, 2, 3))
    })

    it('stay the same as only the values change', async () => {
      const uses = signal<readonly object[]>([
        { use: 'Heating', kwh: 1, color: 'red' },
        { use: 'Car', kwh: 2 },
      ])
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="uses()" nameKey="use" colorKey="color">
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        `,
        { uses },
      )
      const colors = rendered.chart.colors()

      uses.set([
        { use: 'Heating', kwh: 3, color: 'red' },
        { use: 'Car', kwh: 4 },
      ])
      await nextFrame(rendered)

      expect(rendered.chart.colors()).toBe(colors)
    })
  })

  it('lists its pies in the order they are written', async () => {
    const rendered = await renderPieChart(
      `
        <mira-pie-chart [data]="data" [width]="220" [height]="220">
          <mira-pie dataKey="a" />
          <mira-pie dataKey="b" />
        </mira-pie-chart>
      `,
      { data: [{ a: 1, b: 2 }] },
    )

    expect(rendered.chart.pies().map((pie) => pie.dataKey())).toEqual([
      'a',
      'b',
    ])
  })

  describe('pointer', () => {
    // Slices of a quarter, a quarter and a half, from 12 o'clock round.
    const data = [{ kwh: 1 }, { kwh: 1 }, { kwh: 2 }]

    it('makes the datum whose slice is under the pointer the active one', async () => {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        `,
        { data },
      )
      const actives = []

      for (const degrees of [45, 135, 270, 0, 90]) {
        await pointAt(rendered, ...aroundPie(degrees, 50))
        actives.push(rendered.chart.activeIndex())
      }

      expect(actives).toEqual([0, 1, 2, 0, 1])
      expect(rendered.chart.pointer()).toEqual(
        jasmine.objectContaining({ x: 160, y: jasmine.any(Number) }),
      )
    })

    it('has no active datum over the hole, past the edge, or once the pointer leaves', async () => {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="kwh" innerRadius="50%" />
          </mira-pie-chart>
        `,
        { data },
      )
      const actives = []

      for (const distance of [0, 49, 51, 99, 101]) {
        await pointAt(rendered, ...aroundPie(45, distance))
        actives.push(rendered.chart.activeIndex())
      }

      await leave(rendered)

      expect(actives).toEqual([null, null, 0, 0, null])
      expect(rendered.chart.activeIndex()).toBeNull()
      expect(rendered.chart.pointer()).toBeNull()
    })

    it('gives the active datum, its name and the middle of its slice, the same as the pointer moves about the slice', async () => {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="uses" nameKey="use" [width]="220" [height]="220">
            <mira-pie dataKey="kwh" innerRadius="50%" />
          </mira-pie-chart>
        `,
        {
          uses: [
            { use: 'Heating', kwh: 1 },
            { use: 'Car', kwh: 3 },
          ],
        },
      )

      await pointAt(rendered, ...aroundPie(45, 80))

      const active = rendered.chart.active()

      // Heating, a quarter: its middle is 75px out, at 45°.
      expect(active).toEqual({
        index: 0,
        datum: { use: 'Heating', kwh: 1 },
        name: 'Heating',
        angle: Math.PI / 4,
        x: jasmine.any(Number),
        y: jasmine.any(Number),
      })
      expect(active?.x).toBeCloseTo(110 + 75 * Math.SQRT1_2, 6)
      expect(active?.y).toBeCloseTo(110 - 75 * Math.SQRT1_2, 6)

      await pointAt(rendered, ...aroundPie(30, 90))

      expect(rendered.chart.active()).toBe(active)

      await pointAt(rendered, ...aroundPie(200, 80))

      expect(rendered.chart.active()).toEqual(
        jasmine.objectContaining({
          index: 1,
          datum: { use: 'Car', kwh: 3 },
          name: 'Car',
        }),
      )
    })

    it('moves the middle of the active slice with the chart as it resizes under a pointer that stays put', async () => {
      const width = signal(220)
      const rendered = await renderPieChart(
        `
          <div style="height: 220px" [style.width.px]="width()">
            <mira-pie-chart [data]="data">
              <mira-pie dataKey="kwh" />
            </mira-pie-chart>
          </div>
        `,
        { width, data },
      )

      // A quarter, a quarter and a half: the first one's middle is at 45°.
      await pointAt(rendered, ...aroundPie(45, 30))

      const before = rendered.chart.active()

      width.set(260)
      await nextFrame(rendered)

      expect(rendered.chart.active()?.index).toBe(0)
      expect(rendered.chart.active()?.x).toBeCloseTo((before?.x ?? 0) + 20, 6)
    })

    it('moves the middle of the active slice down as the chart grows taller under a pointer that stays put', async () => {
      const height = signal(220)
      const rendered = await renderPieChart(
        `
          <div style="width: 220px" [style.height.px]="height()">
            <mira-pie-chart [data]="data">
              <mira-pie dataKey="kwh" />
            </mira-pie-chart>
          </div>
        `,
        { height, data },
      )

      await pointAt(rendered, ...aroundPie(45, 30))

      const before = rendered.chart.active()

      height.set(260)
      await nextFrame(rendered)

      expect(rendered.chart.active()?.index).toBe(0)
      expect(rendered.chart.active()?.y).toBeCloseTo((before?.y ?? 0) + 20, 6)
    })

    it('finds the slices round the center of the room its margin leaves', async () => {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart
            [data]="data"
            [width]="300"
            [height]="220"
            [margin]="{ left: 100 }"
          >
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        `,
        { data },
      )

      // The center is at 195,110: this point is on its left, in the half.
      await pointAt(rendered, 195 - 30, 110 - 5)

      expect(rendered.chart.activeIndex()).toBe(2)
    })

    it('finds the datum in whichever ring is under the pointer, and none between them', async () => {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="last" outerRadius="40%" />
            <mira-pie dataKey="kwh" innerRadius="60%" />
          </mira-pie-chart>
        `,
        {
          data: [
            { kwh: 1, last: 3 },
            { kwh: 1, last: 1 },
          ],
        },
      )
      const actives = []

      for (const distance of [30, 50, 80]) {
        await pointAt(rendered, ...aroundPie(225, distance))
        actives.push(rendered.chart.activeIndex())
      }

      expect(actives).toEqual([0, null, 1])
    })

    it('gives the datum to the pie drawn last, on top, where pies overlap', async () => {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="a" />
            <mira-pie dataKey="b" />
          </mira-pie-chart>
        `,
        {
          data: [
            { a: 1, b: 1 },
            { a: 1, b: 3 },
          ],
        },
      )

      await pointAt(rendered, ...aroundPie(135, 50))

      expect(rendered.chart.activeIndex()).toBe(1)
    })

    it('finds the slices round the pie’s center in a chart wider than tall', async () => {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="400" [height]="200">
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        `,
        { data },
      )
      const actives = []

      for (const [x, y] of [
        [200 + 35, 100 - 35],
        [200 - 50, 100],
        [200 + 85, 100],
        [200 + 95, 100],
      ]) {
        await pointAt(rendered, x, y)
        actives.push(rendered.chart.activeIndex())
      }

      expect(actives).toEqual([0, 2, 1, null])
    })

    it('finds the slices between swapped radii', async () => {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="kwh" [innerRadius]="100" [outerRadius]="50" />
          </mira-pie-chart>
        `,
        { data },
      )
      const actives = []

      for (const distance of [30, 75]) {
        await pointAt(rendered, ...aroundPie(45, distance))
        actives.push(rendered.chart.activeIndex())
      }

      expect(actives).toEqual([null, 0])
    })

    it('looks under a pie with no slice there', async () => {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="a" />
            <mira-pie dataKey="b" />
          </mira-pie-chart>
        `,
        {
          data: [
            { a: 1, b: null },
            { a: 1, b: 0 },
          ],
        },
      )

      await pointAt(rendered, ...aroundPie(135, 50))

      expect(rendered.chart.activeIndex()).toBe(0)
    })

    it('tells a datum with no slice from the one after it', async () => {
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        `,
        { data: [{ kwh: 1 }, { kwh: null }, { kwh: 1 }] },
      )

      await pointAt(rendered, ...aroundPie(270, 50))

      expect(rendered.chart.activeIndex()).toBe(2)
    })

    it('follows the data under a pointer that stays put', async () => {
      const uses = signal<readonly object[]>(data)
      const rendered = await renderPieChart(
        `
          <mira-pie-chart [data]="uses()" [width]="220" [height]="220">
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        `,
        { uses },
      )

      await pointAt(rendered, ...aroundPie(45, 50))
      uses.set([{ kwh: 0.1 }, { kwh: 1 }])
      await nextFrame(rendered)

      expect(rendered.chart.activeIndex()).toBe(1)
    })
  })

  describe('animation', () => {
    // A pie chart 220px square that moves its slices for 1s: halves of
    // heating and the car, turning to three quarters and a quarter as the
    // data change.
    async function render() {
      const data = signal<readonly object[]>([
        { use: 'Heating', kwh: 1 },
        { use: 'Car', kwh: 1 },
      ])
      const hidden = signal<readonly string[]>([])
      const width = signal(220)
      const hole = signal<number | null>(null)
      const animated = signal(true)
      const rendered = await renderPieChart(
        `
          <mira-pie-chart
            [data]="data()"
            nameKey="use"
            [hiddenNames]="hidden()"
            [width]="width()"
            [height]="220"
            [animated]="animated()"
            [style.--mira-animation-duration]="'1000ms'"
          >
            <mira-pie dataKey="kwh" [innerRadius]="hole()" />
          </mira-pie-chart>
        `,
        { data, hidden, width, hole, animated },
      )

      return { ...rendered, data, hidden, width, hole, animated }
    }

    // The animations the chart plays on its element.
    function animationsOf(rendered: RenderedPieChart): Animation[] {
      return chartElementOf(rendered).getAnimations()
    }

    const turned = [
      { use: 'Heating', kwh: 3 },
      { use: 'Car', kwh: 1 },
    ]

    it('moves nothing on its first render', async () => {
      const rendered = await render()

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('starts a move at 0 as the values change, and takes --mira-animation-duration to end it at 1', async () => {
      const rendered = await render()

      rendered.data.set(turned)
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(0)
      expect(animationsOf(rendered).length).toBe(1)
      expect(animationsOf(rendered)[0].effect?.getTiming().duration).toBe(1000)

      await moveTo(rendered, 500)

      expect(rendered.chart.animationProgress()).toBe(0.5)

      await moveTo(rendered, 'end')

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('starts a move as a name is hidden, and as it is shown again', async () => {
      const rendered = await render()

      rendered.hidden.set(['Car'])
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(0)
      expect(animationsOf(rendered).length).toBe(1)

      await moveTo(rendered, 'end')
      rendered.hidden.set([])
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(0)
      expect(animationsOf(rendered).length).toBe(1)
    })

    it("moves nothing as it resizes, or as a pie's radii change", async () => {
      const rendered = await render()

      rendered.width.set(300)
      await nextFrame(rendered)

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])

      rendered.hole.set(40)
      await nextFrame(rendered)

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('moves nothing with animated off, and puts the slices where they go as it turns off in the middle of a move', async () => {
      const rendered = await render()

      rendered.data.set(turned)
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)
      rendered.animated.set(false)
      await nextFrame(rendered)

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])

      rendered.data.set([
        { use: 'Heating', kwh: 1 },
        { use: 'Car', kwh: 1 },
      ])
      await nextFrame(rendered)

      expect(rendered.chart.animationProgress()).toBe(1)
      expect(animationsOf(rendered)).toEqual([])
    })

    it('finds the datum under the pointer where the slices go, while they move there', async () => {
      const rendered = await render()

      // At half past 7, half way out: the car's half of the circle, and
      // heating's three quarters once the slices get there.
      await pointAt(rendered, 110 - 25 * Math.SQRT2, 110 + 25 * Math.SQRT2)

      expect(rendered.chart.activeIndex()).toBe(1)

      rendered.data.set(turned)
      await rendered.fixture.whenStable()

      expect(rendered.chart.animationProgress()).toBe(0)
      expect(rendered.chart.activeIndex()).toBe(0)
      expect(rendered.chart.active()?.angle).toBe((3 * Math.PI) / 4)
    })
  })

  it('draws its layers, a pie among them, in the order they are written, and their top layer over them all', async () => {
    const { svg } = await renderPieChart(
      `
        <mira-pie-chart [width]="400" [height]="200">
          <app-mark name="first" />
          <mira-pie dataKey="kwh" />
          <app-mark name="last" />
        </mira-pie-chart>
      `,
      {},
      [Mark],
    )

    expect(outletsOf(svg)).toEqual([
      'first',
      '',
      'last',
      'first on top',
      'last on top',
    ])
  })
})
