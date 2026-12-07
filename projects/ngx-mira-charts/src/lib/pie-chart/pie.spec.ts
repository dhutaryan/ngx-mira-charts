import {
  type Signal,
  type WritableSignal,
  isSignal,
  signal,
} from '@angular/core'

import {
  type RenderedPieChart,
  leave,
  moveTo,
  nextFrame,
  pointAt,
  renderPieChart,
  translation,
} from '../../spec-helpers/chart'
import { sliceMiddle, slicePath } from '../core/utils/path'
import { type SliceAngles, sliceAngles } from '../core/utils/pie'
import { anglesBetween } from '../core/utils/tween'
import { MOVED_OUT } from './pie'

// A home's energy over a year, in kWh, by what it went to.
const uses = [
  { use: 'Heating', kwh: 1 },
  { use: 'Hot water', kwh: 1 },
  { use: 'Car', kwh: 2 },
]

// The whole circle of radius 100, as the pie draws a slice of it all.
const CIRCLE = 'M0,-100A100,100,0,1,1,0,100A100,100,0,1,1,0,-100Z'

// The theme's first eight colors on a light page, as the page paints them.
const PALETTE = [
  'rgb(37, 125, 224)',
  'rgb(244, 114, 48)',
  'rgb(0, 184, 148)',
  'rgb(242, 166, 0)',
  'rgb(238, 127, 172)',
  'rgb(0, 138, 23)',
  'rgb(106, 76, 226)',
  'rgb(236, 70, 71)',
]

// A pie of `data` in a chart 220px square: with its margin of 10px, the pie
// is 100 across from its middle, at 110,110.
function render(
  data: readonly object[] | Signal<readonly object[]>,
): Promise<RenderedPieChart> {
  return renderPieChart(
    `
      <mira-pie-chart [data]="data()" [width]="220" [height]="220">
        <mira-pie dataKey="kwh" />
      </mira-pie-chart>
    `,
    { data: isSignal(data) ? data : signal(data) },
  )
}

function slicesOf(svg: SVGSVGElement): SVGPathElement[] {
  return Array.from(svg.querySelectorAll('path.mira-pie-slice'))
}

function pathsOf(svg: SVGSVGElement): Array<string | null> {
  return slicesOf(svg).map((slice) => slice.getAttribute('d'))
}

describe('MiraPie', () => {
  it('draws a slice for each datum, its share of the circle, from 12 o’clock round in the order of the data', async () => {
    const { svg } = await render(uses)

    expect(pathsOf(svg)).toEqual([
      'M0,0L0,-100A100,100,0,0,1,100,0Z',
      'M0,0L100,0A100,100,0,0,1,0,100Z',
      'M0,0L0,100A100,100,0,0,1,-100,0A100,100,0,0,1,0,-100Z',
    ])
  })

  it('draws around the middle of the chart, as big as fits', async () => {
    const { svg } = await renderPieChart(
      `
        <mira-pie-chart [data]="data" [width]="400" [height]="200">
          <mira-pie dataKey="kwh" />
        </mira-pie-chart>
      `,
      { data: [{ kwh: 1 }] },
    )
    const pie = svg.querySelector('g.mira-pie')

    if (!pie) throw new Error('no pie')

    expect(translation(pie)).toEqual({ x: 200, y: 100 })
    expect(pathsOf(svg)).toEqual(['M0,-90A90,90,0,1,1,0,90A90,90,0,1,1,0,-90Z'])
  })

  it('cuts the pie by the values under its dataKey', async () => {
    const { svg } = await renderPieChart(
      `
        <mira-pie-chart [data]="data" [width]="220" [height]="220">
          <mira-pie dataKey="solar" />
        </mira-pie-chart>
      `,
      {
        data: [
          { kwh: 1, solar: 3 },
          { kwh: 3, solar: 1 },
        ],
      },
    )

    expect(pathsOf(svg)).toEqual([
      'M0,0L0,-100A100,100,0,0,1,100,0A100,100,0,0,1,0,100' +
        'A100,100,0,0,1,-100,0Z',
      'M0,0L-100,0A100,100,0,0,1,0,-100Z',
    ])
  })

  it('colors the slices from the palette, in the order of the data, from its first color again past the eighth', async () => {
    const { svg } = await render(Array.from({ length: 9 }, () => ({ kwh: 1 })))

    expect(slicesOf(svg).map((slice) => getComputedStyle(slice).fill)).toEqual([
      ...PALETTE,
      PALETTE[0],
    ])
  })

  it('draws no slice for a datum with no value above zero, and leaves the others their colors', async () => {
    const { svg } = await render([
      { kwh: 1 },
      { kwh: null },
      { kwh: 0 },
      { kwh: -1 },
      { kwh: 'many' },
      {},
      { kwh: 1 },
    ])

    expect(pathsOf(svg)).toEqual([
      'M0,0L0,-100A100,100,0,0,1,100,0A100,100,0,0,1,0,100Z',
      'M0,0L0,100A100,100,0,0,1,-100,0A100,100,0,0,1,0,-100Z',
    ])
    expect(slicesOf(svg).map((slice) => getComputedStyle(slice).fill)).toEqual([
      PALETTE[0],
      PALETTE[6],
    ])
  })

  it('draws a datum alone as the whole circle', async () => {
    const { svg } = await render([{ kwh: 0 }, { kwh: 3 }])

    expect(pathsOf(svg)).toEqual([CIRCLE])
  })

  it('draws nothing without data', async () => {
    const { svg } = await render([])

    expect(slicesOf(svg)).toEqual([])
  })

  it('follows the data, keeping the slice of each datum', async () => {
    const data = signal<readonly object[]>(uses)
    const rendered = await render(data)
    const [first] = slicesOf(rendered.svg)

    data.set([{ kwh: 1 }, { kwh: 3 }])
    await nextFrame(rendered)

    expect(pathsOf(rendered.svg)).toEqual([
      'M0,0L0,-100A100,100,0,0,1,100,0Z',
      'M0,0L100,0A100,100,0,0,1,0,100A100,100,0,0,1,-100,0' +
        'A100,100,0,0,1,0,-100Z',
    ])
    expect(slicesOf(rendered.svg)[0]).toBe(first)
  })

  it('keeps the slice of each datum as one before it loses its value', async () => {
    const data = signal<readonly object[]>([{ kwh: 1 }, { kwh: 1 }])
    const rendered = await render(data)
    const [, second] = slicesOf(rendered.svg)

    data.set([{ kwh: null }, { kwh: 1 }])
    await nextFrame(rendered)

    expect(slicesOf(rendered.svg).length).toBe(1)
    expect(slicesOf(rendered.svg)[0]).toBe(second)
  })

  it('keeps the color of each slice by its name as data come and go', async () => {
    const data = signal<readonly object[]>([
      { use: 'Heating', kwh: 1 },
      { use: 'Hot water', kwh: 1 },
      { use: 'Car', kwh: 1 },
    ])
    const rendered = await renderPieChart(
      `
        <mira-pie-chart [data]="data()" nameKey="use" [width]="220" [height]="220">
          <mira-pie dataKey="kwh" />
        </mira-pie-chart>
      `,
      { data },
    )

    data.set([
      { use: 'Car', kwh: 1 },
      { use: 'Hot water', kwh: 1 },
      { use: 'Cooking', kwh: 1 },
    ])
    await nextFrame(rendered)

    expect(
      slicesOf(rendered.svg).map((slice) => getComputedStyle(slice).fill),
    ).toEqual([PALETTE[2], PALETTE[1], PALETTE[0]])
  })

  it('fills the slices of a name with a color of its own in it, and the rest from the palette', async () => {
    const { svg } = await renderPieChart(
      `
        <mira-pie-chart
          [data]="data"
          nameKey="use"
          colorKey="color"
          [width]="220"
          [height]="220"
        >
          <mira-pie dataKey="kwh" />
        </mira-pie-chart>
      `,
      {
        data: [
          { use: 'Car', kwh: 1, color: '#d97706' },
          { use: 'Bus', kwh: 1 },
          { use: 'Car', kwh: 1 },
          { use: 'Bike', kwh: 1, color: 'rgb(1, 2, 3)' },
        ],
      },
    )

    expect(slicesOf(svg).map((slice) => getComputedStyle(slice).fill)).toEqual([
      'rgb(217, 119, 6)',
      PALETTE[0],
      'rgb(217, 119, 6)',
      'rgb(1, 2, 3)',
    ])
  })

  it('colors the slices of a datum alike in every ring', async () => {
    const { svg } = await renderPieChart(
      `
        <mira-pie-chart [data]="data" nameKey="use" [width]="220" [height]="220">
          <mira-pie dataKey="last" outerRadius="40%" />
          <mira-pie dataKey="kwh" innerRadius="60%" />
        </mira-pie-chart>
      `,
      {
        data: [
          { use: 'Heating', kwh: 1, last: 1 },
          { use: 'Car', kwh: null, last: 1 },
          { use: 'Cooking', kwh: 1, last: 1 },
        ],
      },
    )
    const rings = Array.from(svg.querySelectorAll('g.mira-pie'), (pie) =>
      Array.from(
        pie.querySelectorAll('path'),
        (path) => getComputedStyle(path).fill,
      ),
    )

    expect(rings).toEqual([
      [PALETTE[0], PALETTE[1], PALETTE[2]],
      [PALETTE[0], PALETTE[2]],
    ])
  })

  it('draws the line between the slices in the color behind the page by default', async () => {
    const { svg } = await renderPieChart(
      `
        <div style="color-scheme: light">
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        </div>
      `,
      { data: [{ kwh: 1 }, { kwh: 1 }] },
    )
    const [slice] = slicesOf(svg)

    expect(getComputedStyle(slice).stroke).toBe('rgb(255, 255, 255)')
  })

  it('keeps the slices apart with a thin line in the color behind the chart', async () => {
    const { svg } = await renderPieChart(
      `
        <div style="--mira-background: #123456">
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        </div>
      `,
      { data: [{ kwh: 1 }, { kwh: 1 }] },
    )
    const [slice] = slicesOf(svg)

    expect(getComputedStyle(slice).stroke).toBe('rgb(18, 52, 86)')
    expect(getComputedStyle(slice).strokeWidth).toBe('1px')
    expect(getComputedStyle(slice).strokeLinejoin).toBe('round')
  })

  describe('hidden names', () => {
    // The halves of the circle, from 12 o'clock round, as the two slices of
    // a pie that has only two of the same value left.
    const HALVES = [
      'M0,0L0,-100A100,100,0,0,1,100,0A100,100,0,0,1,0,100Z',
      'M0,0L0,100A100,100,0,0,1,-100,0A100,100,0,0,1,0,-100Z',
    ]

    // A pie of `data`, named by `use`, in a chart 220px square, that hides
    // `hidden`.
    function renderHiding(
      hidden: Signal<readonly string[]>,
      data: readonly object[] = uses,
    ): Promise<RenderedPieChart> {
      return renderPieChart(
        `
          <mira-pie-chart
            [data]="data"
            nameKey="use"
            [hiddenNames]="hidden()"
            [width]="220"
            [height]="220"
          >
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        `,
        { data, hidden },
      )
    }

    function fillsOf(svg: SVGSVGElement): string[] {
      return slicesOf(svg).map((slice) => getComputedStyle(slice).fill)
    }

    it('draws no slice for a hidden name, and closes the others up to fill the circle', async () => {
      const { svg } = await renderHiding(signal(['Car']))

      expect(pathsOf(svg)).toEqual(HALVES)
    })

    it('leaves the others their colors, and gives a hidden name its own back as it shows again', async () => {
      const hidden = signal<readonly string[]>(['Heating'])
      const rendered = await renderHiding(hidden)

      expect(fillsOf(rendered.svg)).toEqual([PALETTE[1], PALETTE[2]])

      hidden.set([])
      await nextFrame(rendered)

      expect(fillsOf(rendered.svg)).toEqual(PALETTE.slice(0, 3))
    })

    it('hides every datum with the name', async () => {
      const { svg } = await renderHiding(signal(['Car']), [
        { use: 'Heating', kwh: 1 },
        { use: 'Car', kwh: 1 },
        { use: 'Hot water', kwh: 1 },
        { use: 'Car', kwh: 1 },
      ])

      expect(pathsOf(svg)).toEqual(HALVES)
    })

    it('hides a datum without a name by its index', async () => {
      const { svg } = await renderHiding(signal(['2']), [
        { kwh: 1 },
        { kwh: 1 },
        { kwh: 2 },
      ])

      expect(pathsOf(svg)).toEqual(HALVES)
    })

    it('hides a name in every pie', async () => {
      const { svg } = await renderPieChart(
        `
          <mira-pie-chart
            [data]="uses"
            nameKey="use"
            [hiddenNames]="['Car']"
            [width]="220"
            [height]="220"
          >
            <mira-pie dataKey="kwh" outerRadius="40" />
            <mira-pie dataKey="kwh" innerRadius="60" />
          </mira-pie-chart>
        `,
        { uses },
      )
      const pies = Array.from(svg.querySelectorAll('g.mira-pie'), (pie) =>
        Array.from(
          pie.querySelectorAll('path.mira-pie-slice'),
          (slice) => getComputedStyle(slice).fill,
        ),
      )

      expect(pies).toEqual([
        [PALETTE[0], PALETTE[1]],
        [PALETTE[0], PALETTE[1]],
      ])
    })

    it('draws no slice with every name hidden', async () => {
      const { svg } = await renderHiding(
        signal(['Heating', 'Hot water', 'Car']),
      )

      expect(slicesOf(svg)).toEqual([])
    })

    it('finds the slice that closed up over a hidden one, under a pointer that stays put', async () => {
      const hidden = signal<readonly string[]>([])
      const rendered = await renderHiding(hidden)

      // At 9 o'clock, half way out: in the car's half of the circle.
      await pointAt(rendered, 60, 110)

      expect(rendered.chart.activeIndex()).toBe(2)

      hidden.set(['Car'])
      await nextFrame(rendered)

      expect(rendered.chart.activeIndex()).toBe(1)
    })
  })

  describe('as it comes into the chart', () => {
    // A pie of `data`, named by `use`, in a chart 220px square whose
    // animations take a second, and a ring around it while `ring` is on.
    async function renderSweeping(
      data: readonly object[] = uses,
      { animated = true } = {},
    ) {
      const rows = signal(data)
      const hidden = signal<readonly string[]>([])
      const ring = signal(false)
      const isAnimated = signal(animated)
      const rendered = await renderPieChart(
        `
          <mira-pie-chart
            [data]="rows()"
            nameKey="use"
            [hiddenNames]="hidden()"
            [width]="220"
            [height]="220"
            [animated]="animated()"
            [style.--mira-animation-duration]="'1000ms'"
          >
            <mira-pie dataKey="kwh" outerRadius="50%" />
            @if (ring()) {
              <mira-pie dataKey="kwh" innerRadius="60%" />
            }
          </mira-pie-chart>
        `,
        { rows, hidden, ring, animated: isAnimated },
      )

      return { ...rendered, rows, hidden, ring, animated: isAnimated }
    }

    // The circle each pie's mask draws as the pie sweeps in, pie by pie.
    function sweepsOf(svg: SVGSVGElement): SVGCircleElement[] {
      return Array.from(svg.querySelectorAll('circle.mira-pie-sweep'))
    }

    // What masks each pie's slices: its own mask while it sweeps in.
    function masksOf(svg: SVGSVGElement): Array<string | null> {
      return Array.from(
        svg.querySelectorAll('g.mira-pie'),
        (pie) => pie.querySelector(':scope > g')?.getAttribute('mask') ?? null,
      )
    }

    it("sweeps in from 12 o'clock round on the chart's first render, over --mira-animation-duration", async () => {
      const rendered = await renderSweeping()
      const [sweep] = sweepsOf(rendered.svg)
      const [sweeping] = sweep.getAnimations()

      expect(sweep.classList).toContain('mira-entering')
      expect(sweeping.effect?.getTiming().duration).toBe(1000)
      expect(masksOf(rendered.svg)).toEqual([
        `url(#${sweep.parentElement!.id})`,
      ])

      // A dash all round, from 12 o'clock: eased in and out, about an eighth
      // of the way round at a quarter of the duration, and half at half.
      expect(sweep.getAttribute('pathLength')).toBe('1')
      expect(sweep.getAttribute('stroke-dasharray')).toBe('1 1')
      expect(sweep.getAttribute('transform')).toBe('rotate(-90)')

      sweeping.pause()
      sweeping.currentTime = 250

      expect(parseFloat(getComputedStyle(sweep).strokeDashoffset)).toBeCloseTo(
        0.8708,
        3,
      )

      sweeping.currentTime = 500

      expect(getComputedStyle(sweep).strokeDashoffset).toBe('0.5px')

      sweeping.finish()
      await nextFrame(rendered)

      expect(sweep.classList).not.toContain('mira-entering')
      expect(masksOf(rendered.svg)).toEqual([null])
    })

    it('shows as it sweeps the slices moved out under the pointer, and the line around them', async () => {
      const { svg } = await renderSweeping()
      const [sweep] = sweepsOf(svg)
      const mask = sweep.parentElement!

      // Half the chart's radius of 100, and 6px out, and 1 for the line.
      expect(sweep.getAttribute('r')).toBe('28.5')
      expect(sweep.getAttribute('stroke-width')).toBe('57')
      expect(
        ['x', 'y', 'width', 'height'].map((name) => mask.getAttribute(name)),
      ).toEqual(['-57', '-57', '114', '114'])
    })

    it('sweeps in as its first slices come after none, which show where they go and move no further', async () => {
      const rendered = await renderSweeping([])

      expect(sweepsOf(rendered.svg)).toEqual([])

      rendered.rows.set(uses)
      await rendered.fixture.whenStable()

      expect(sweepsOf(rendered.svg)[0].classList).toContain('mira-entering')
      expect(pathsOf(rendered.svg)).toEqual(
        sliceAngles([1, 1, 2]).flatMap((slice) =>
          slice === null ? [] : slicePath(0, 50, slice.start, slice.end),
        ),
      )
    })

    it('sweeps in again as a name is shown after every one was hidden', async () => {
      const rendered = await renderSweeping()

      sweepsOf(rendered.svg)[0].getAnimations()[0].finish()
      await nextFrame(rendered)
      rendered.hidden.set(['Heating', 'Hot water', 'Car'])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 'end')

      expect(sweepsOf(rendered.svg)).toEqual([])

      rendered.hidden.set([])
      await rendered.fixture.whenStable()

      expect(sweepsOf(rendered.svg)[0].classList).toContain('mira-entering')
    })

    it('sweeps in a pie added to the chart, by a mask of its own', async () => {
      const rendered = await renderSweeping()

      sweepsOf(rendered.svg)[0].getAnimations()[0].finish()
      await nextFrame(rendered)
      rendered.ring.set(true)
      await rendered.fixture.whenStable()

      const [pie, ring] = sweepsOf(rendered.svg)

      expect(pie.classList).not.toContain('mira-entering')
      expect(ring.classList).toContain('mira-entering')
      expect(ring.parentElement!.id).not.toBe(pie.parentElement!.id)
      expect(masksOf(rendered.svg)).toEqual([
        null,
        `url(#${ring.parentElement!.id})`,
      ])
    })

    it("shows at once with the chart's animated off", async () => {
      const rendered = await renderSweeping(uses, { animated: false })

      await nextFrame(rendered)

      expect(sweepsOf(rendered.svg)[0].classList).not.toContain('mira-entering')
      expect(masksOf(rendered.svg)).toEqual([null])
    })
  })

  describe('as the chart moves it', () => {
    // A pie of `data`, named by `use`, in a chart 220px square that moves
    // for 1s and hides `hidden`.
    async function renderMoving(data: readonly object[]): Promise<
      RenderedPieChart & {
        rows: WritableSignal<readonly object[]>
        hidden: WritableSignal<readonly string[]>
      }
    > {
      const rows = signal(data)
      const hidden = signal<readonly string[]>([])
      const rendered = await renderPieChart(
        `
          <mira-pie-chart
            [data]="rows()"
            nameKey="use"
            [hiddenNames]="hidden()"
            [width]="220"
            [height]="220"
            [style.--mira-animation-duration]="'1000ms'"
          >
            <mira-pie dataKey="kwh" />
          </mira-pie-chart>
        `,
        { rows, hidden },
      )

      return { ...rendered, rows, hidden }
    }

    // The paths of slices at `angles`, as the pie draws them.
    function pathsAt(angles: ReadonlyArray<SliceAngles | null>): string[] {
      return angles.flatMap((slice) =>
        slice === null ? [] : slicePath(0, 100, slice.start, slice.end),
      )
    }

    describe('beside another pie', () => {
      // A pie of `rows` under `key`, half the chart's radius, and a ring of
      // them under `ringKey` around it while `ring` is on, in a chart 220px
      // square that moves for 1s.
      async function renderBeside() {
        const rows = signal<readonly object[]>([
          { a: 1, b: 1 },
          { a: 1, b: 1 },
        ])
        const ring = signal(false)
        const ringKey = signal('a')
        const animated = signal(true)
        const rendered = await renderPieChart(
          `
            <mira-pie-chart
              [data]="rows()"
              [width]="220"
              [height]="220"
              [animated]="animated()"
              [style.--mira-animation-duration]="'1000ms'"
            >
              <mira-pie dataKey="a" outerRadius="50%" />
              @if (ring()) {
                <mira-pie [dataKey]="ringKey()" innerRadius="60%" />
              }
            </mira-pie-chart>
          `,
          { rows, ring, ringKey, animated },
        )

        return { ...rendered, rows, ring, ringKey, animated }
      }

      // The paths of the first pie's slices, as drawn.
      function firstOf(svg: SVGSVGElement): Array<string | null> {
        const pie = svg.querySelector('g.mira-pie')

        return Array.from(
          pie?.querySelectorAll('path.mira-pie-slice') ?? [],
          (slice) => slice.getAttribute('d'),
        )
      }

      // The paths of slices at `angles` in the first pie, 50px across.
      function halfAt(angles: ReadonlyArray<SliceAngles | null>): string[] {
        return angles.flatMap((slice) =>
          slice === null ? [] : slicePath(0, 50, slice.start, slice.end),
        )
      }

      const from = sliceAngles([1, 1])
      const to = sliceAngles([1, 3])

      // The first pie's move from halves to a quarter and three, played
      // through.
      async function moveFirst(
        rendered: Awaited<ReturnType<typeof renderBeside>>,
      ): Promise<void> {
        rendered.rows.set([
          { a: 1, b: 1 },
          { a: 3, b: 1 },
        ])
        await rendered.fixture.whenStable()
        await moveTo(rendered, 'end')
      }

      it('stays where it went as animated turns off and on again', async () => {
        const rendered = await renderBeside()

        await moveFirst(rendered)
        rendered.animated.set(false)
        await nextFrame(rendered)
        rendered.animated.set(true)
        await nextFrame(rendered)

        expect(firstOf(rendered.svg)).toEqual(halfAt(to))
      })

      it('stays where it went as a ring comes, and as it goes', async () => {
        const rendered = await renderBeside()

        await moveFirst(rendered)
        rendered.ring.set(true)
        await rendered.fixture.whenStable()

        expect(firstOf(rendered.svg)).toEqual(halfAt(to))

        rendered.ring.set(false)
        await rendered.fixture.whenStable()

        expect(firstOf(rendered.svg)).toEqual(halfAt(to))
      })

      it("stays where it went as the ring's slices move", async () => {
        const rendered = await renderBeside()

        rendered.ring.set(true)
        await rendered.fixture.whenStable()
        await moveFirst(rendered)
        rendered.ringKey.set('b')
        await rendered.fixture.whenStable()

        expect(firstOf(rendered.svg)).toEqual(halfAt(to))
      })

      it('goes on from where it is drawn as a ring comes in the middle of its move', async () => {
        const rendered = await renderBeside()

        rendered.rows.set([
          { a: 1, b: 1 },
          { a: 3, b: 1 },
        ])
        await rendered.fixture.whenStable()
        await moveTo(rendered, 500)
        rendered.ring.set(true)
        await rendered.fixture.whenStable()

        expect(firstOf(rendered.svg)).toEqual(
          halfAt(anglesBetween(from, to, 0.5)),
        )

        await moveTo(rendered, 'end')

        expect(firstOf(rendered.svg)).toEqual(halfAt(to))
      })
    })

    it('moves its slices from where they were drawn to their new angles', async () => {
      const rendered = await renderMoving([
        { use: 'Heating', kwh: 1 },
        { use: 'Car', kwh: 1 },
      ])
      const from = sliceAngles([1, 1])
      const to = sliceAngles([1, 3])

      rendered.rows.set([
        { use: 'Heating', kwh: 1 },
        { use: 'Car', kwh: 3 },
      ])
      await rendered.fixture.whenStable()

      expect(pathsOf(rendered.svg)).toEqual(pathsAt(from))

      await moveTo(rendered, 500)

      expect(pathsOf(rendered.svg)).toEqual(
        pathsAt(anglesBetween(from, to, 0.5)),
      )

      await moveTo(rendered, 'end')

      expect(pathsOf(rendered.svg)).toEqual(pathsAt(to))
    })

    it("closes a hidden name's slice up where it is, as the others open over it, and opens it again as it's shown", async () => {
      const rendered = await renderMoving(uses)
      const shown = sliceAngles([1, 1, 2])
      const hidden = sliceAngles([1, null, 2])

      rendered.hidden.set(['Hot water'])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      expect(pathsOf(rendered.svg)).toEqual(
        pathsAt(anglesBetween(shown, hidden, 0.5)),
      )

      await moveTo(rendered, 'end')

      expect(pathsOf(rendered.svg)).toEqual(pathsAt(hidden))

      rendered.hidden.set([])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      expect(pathsOf(rendered.svg)).toEqual(
        pathsAt(anglesBetween(hidden, shown, 0.5)),
      )
    })

    it('moves the slice of the datum under the pointer out along its middle on its way', async () => {
      const rendered = await renderMoving([
        { use: 'Heating', kwh: 1 },
        { use: 'Car', kwh: 1 },
      ])

      // At 3 o'clock, half way out: heating's slice, before and after.
      await pointAt(rendered, 160, 110)
      rendered.rows.set([
        { use: 'Heating', kwh: 3 },
        { use: 'Car', kwh: 1 },
      ])
      await rendered.fixture.whenStable()
      await moveTo(rendered, 500)

      const [heating] = anglesBetween(
        sliceAngles([1, 1]),
        sliceAngles([3, 1]),
        0.5,
      )

      expect(slicesOf(rendered.svg)[0].getAttribute('transform')).toBe(
        `translate(${sliceMiddle(MOVED_OUT, heating!.start, heating!.end)})`,
      )
    })
  })

  describe('under the pointer', () => {
    // The transform of each slice of each pie, as the svg has them.
    function movesOf(svg: SVGSVGElement): Array<Array<string | null>> {
      return Array.from(svg.querySelectorAll('g.mira-pie'), (pie) =>
        Array.from(pie.querySelectorAll('path'), (path) =>
          path.getAttribute('transform'),
        ),
      )
    }

    it('moves the slice of the datum under the pointer out by 6px along its middle, and back as the pointer leaves', async () => {
      const rendered = await render(uses)

      await pointAt(rendered, 110 + 35, 110 - 35)

      expect(movesOf(rendered.svg)).toEqual([
        ['translate(4.24,-4.24)', null, null],
      ])

      await leave(rendered)

      expect(movesOf(rendered.svg)).toEqual([[null, null, null]])
    })

    it('moves the slices of the datum out in every ring', async () => {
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

      await pointAt(rendered, 110 - 80, 110)

      expect(movesOf(rendered.svg)).toEqual([
        [null, 'translate(-4.24,-4.24)'],
        [null, 'translate(-6,0)'],
      ])
    })

    it('moves out the slice of the datum under the pointer, a datum without one before it', async () => {
      const rendered = await render([{ kwh: 1 }, { kwh: null }, { kwh: 1 }])

      await pointAt(rendered, 110 - 50, 110)

      expect(movesOf(rendered.svg)).toEqual([[null, 'translate(-6,0)']])
    })

    it('moves out a slice past half the pie too', async () => {
      const rendered = await render([{ kwh: 3 }, { kwh: 1 }])

      await pointAt(rendered, 110 + 35, 110 + 35)

      expect(movesOf(rendered.svg)).toEqual([['translate(4.24,4.24)', null]])
    })

    it('leaves a slice of the whole pie where it is', async () => {
      const rendered = await render([{ kwh: 1 }])

      await pointAt(rendered, 110 + 35, 110 - 35)

      expect(movesOf(rendered.svg)).toEqual([[null]])
    })

    // Its ends meet to the hundredth of a px: it's drawn as the whole circle.
    it('leaves a slice drawn as the whole pie where it is', async () => {
      const rendered = await render([{ kwh: 1 }, { kwh: 1e9 }])

      await pointAt(rendered, 110 - 35, 110 + 35)

      expect(rendered.svg.querySelectorAll('path')[1].getAttribute('d')).toBe(
        CIRCLE,
      )
      expect(movesOf(rendered.svg)).toEqual([[null, null]])
    })
  })

  describe('radii', () => {
    // A pie of two halves, with `attributes` of its own, in a chart 220px
    // square: the room is 100 across from its middle.
    async function halves(attributes: string): Promise<Array<string | null>> {
      const { svg } = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="kwh" ${attributes} />
          </mira-pie-chart>
        `,
        { data: [{ kwh: 1 }, { kwh: 1 }] },
      )

      return pathsOf(svg)
    }

    it('leaves a hole of innerRadius in the middle, a share of the room', async () => {
      expect(await halves('innerRadius="50%"')).toEqual([
        'M0,-100A100,100,0,0,1,100,0A100,100,0,0,1,0,100' +
          'L0,50A50,50,0,0,0,50,0A50,50,0,0,0,0,-50Z',
        'M0,100A100,100,0,0,1,-100,0A100,100,0,0,1,0,-100' +
          'L0,-50A50,50,0,0,0,-50,0A50,50,0,0,0,0,50Z',
      ])
    })

    it('reaches as far as outerRadius', async () => {
      expect(await halves('outerRadius="50%"')).toEqual([
        'M0,0L0,-50A50,50,0,0,1,50,0A50,50,0,0,1,0,50Z',
        'M0,0L0,50A50,50,0,0,1,-50,0A50,50,0,0,1,0,-50Z',
      ])
    })

    it('takes radii in px, as numbers and as text', async () => {
      expect(await halves('[innerRadius]="20" outerRadius="40"')).toEqual([
        'M0,-40A40,40,0,0,1,40,0A40,40,0,0,1,0,40' +
          'L0,20A20,20,0,0,0,20,0A20,20,0,0,0,0,-20Z',
        'M0,40A40,40,0,0,1,-40,0A40,40,0,0,1,0,-40' +
          'L0,-20A20,20,0,0,0,-20,0A20,20,0,0,0,0,20Z',
      ])
    })

    it('takes a radius that is not one, or null, as none', async () => {
      expect(await halves('innerRadius="auto" [outerRadius]="null"')).toEqual([
        'M0,0L0,-100A100,100,0,0,1,100,0A100,100,0,0,1,0,100Z',
        'M0,0L0,100A100,100,0,0,1,-100,0A100,100,0,0,1,0,-100Z',
      ])
    })

    it('takes a radius below zero as zero', async () => {
      const { svg } = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="kwh" [innerRadius]="-10" outerRadius="50%" />
            <mira-pie dataKey="kwh" [outerRadius]="-10" />
          </mira-pie-chart>
        `,
        { data: [{ kwh: 1 }] },
      )

      expect(pathsOf(svg)).toEqual([
        'M0,-50A50,50,0,1,1,0,50A50,50,0,1,1,0,-50Z',
        'M0,0A0,0,0,1,1,0,0A0,0,0,1,1,0,0Z',
      ])
    })

    // At a radius of 40.005, the big slice's ends round to points 0.03 px
    // apart, and one arc between them is drawn round a center 12.8px off.
    it('draws a slice of all but a sliver round the middle, however its ends round', async () => {
      const { svg } = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="100.01" [height]="100.01">
            <mira-pie dataKey="kwh" innerRadius="60%" />
          </mira-pie-chart>
        `,
        { data: [{ kwh: 1 }, { kwh: 9999 }] },
      )
      const [, big] = slicesOf(svg)
      const reach = 40.005 * 0.97
      // Every 5° from 12 o'clock round, clear of the sliver at its start.
      const angles = Array.from(
        { length: 71 },
        (_, step) => ((step + 1) * 5 * Math.PI) / 180,
      )

      expect(
        angles.filter(
          (angle) =>
            !big.isPointInFill(
              new DOMPoint(reach * Math.sin(angle), -reach * Math.cos(angle)),
            ),
        ),
      ).toEqual([])
    })

    it('draws a whole ring for a datum alone', async () => {
      const { svg } = await renderPieChart(
        `
          <mira-pie-chart [data]="data" [width]="220" [height]="220">
            <mira-pie dataKey="kwh" innerRadius="60%" />
          </mira-pie-chart>
        `,
        { data: [{ kwh: 1 }] },
      )

      expect(pathsOf(svg)).toEqual([
        'M0,-100A100,100,0,1,1,0,100A100,100,0,1,1,0,-100Z' +
          'M0,-60A60,60,0,1,0,0,60A60,60,0,1,0,0,-60Z',
      ])
    })

    it('makes rings of pies with radii of their own, around the same middle', async () => {
      const { svg } = await renderPieChart(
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
      const pies = Array.from(svg.querySelectorAll('g.mira-pie'))

      expect(pies.map((pie) => translation(pie))).toEqual([
        { x: 110, y: 110 },
        { x: 110, y: 110 },
      ])
      expect(
        pies.map((pie) =>
          Array.from(pie.querySelectorAll('path'), (path) =>
            path.getAttribute('d'),
          ),
        ),
      ).toEqual([
        [
          'M0,0L0,-40A40,40,0,0,1,40,0A40,40,0,0,1,0,40A40,40,0,0,1,-40,0Z',
          'M0,0L-40,0A40,40,0,0,1,0,-40Z',
        ],
        [
          'M0,-100A100,100,0,0,1,100,0A100,100,0,0,1,0,100' +
            'L0,60A60,60,0,0,0,60,0A60,60,0,0,0,0,-60Z',
          'M0,100A100,100,0,0,1,-100,0A100,100,0,0,1,0,-100' +
            'L0,-60A60,60,0,0,0,-60,0A60,60,0,0,0,0,60Z',
        ],
      ])
    })

    it('follows the room with radii in %, and keeps those in px', async () => {
      const width = signal(220)
      const rendered = await renderPieChart(
        `
          <div style="height: 220px" [style.width.px]="width()">
            <mira-pie-chart [data]="data">
              <mira-pie dataKey="kwh" innerRadius="50%" [outerRadius]="80" />
            </mira-pie-chart>
          </div>
        `,
        { width, data: [{ kwh: 1 }] },
      )

      width.set(120)
      await nextFrame(rendered)

      expect(pathsOf(rendered.svg)).toEqual([
        'M0,-80A80,80,0,1,1,0,80A80,80,0,1,1,0,-80Z' +
          'M0,-25A25,25,0,1,0,0,25A25,25,0,1,0,0,-25Z',
      ])
    })
  })
})
