import {
  ChangeDetectionStrategy,
  Component,
  Input,
  type Signal,
  type Type,
  computed,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core'
import { By } from '@angular/platform-browser'

import {
  type RenderedChart,
  pointAt,
  renderChart,
  renderPieChart,
} from '../../spec-helpers/chart'
import { MiraCartesianChart } from './cartesian/cartesian-chart'
import { MiraCartesianContext } from './cartesian/cartesian-context'
import { MiraChart } from './chart'
import {
  MiraChartLayer,
  MiraLayerContent,
  MiraTopLayerContent,
} from './chart-layer'
import { MiraSeries } from './series'

// A line across the plot at `value`, as MiraChartLayer's example draws one.
@Component({
  selector: 'app-target',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => Target) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:line
        class="app-target"
        [attr.x1]="chart.plot().left"
        [attr.x2]="chart.plot().left + chart.plot().width"
        [attr.y1]="y()"
        [attr.y2]="y()"
      />
    </ng-template>
  `,
})
class Target extends MiraChartLayer {
  readonly value = input.required<number>()

  protected readonly chart = inject(MiraCartesianContext)
  protected readonly y = computed(() => this.chart.yScale()(this.value()))
}

// The height of such a line alone, at a value that comes in as a plain
// @Input, not a signal.
@Component({
  selector: 'app-plain-target',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => PlainTarget) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:line class="app-plain-target" [attr.y1]="chart.yScale()(value)" />
    </ng-template>
  `,
})
class PlainTarget extends MiraChartLayer {
  @Input({ required: true }) value = 0

  protected readonly chart = inject(MiraCartesianContext)
}

// A rect over each datum's band, by the context's band width. Without bands,
// a marker of its own.
@Component({
  selector: 'app-band-reader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => BandReader) },
  ],
  template: `
    <ng-template miraLayerContent>
      @if (bands(); as bands) {
        @for (band of bands; track band.index) {
          <svg:rect
            class="app-band"
            height="10"
            [attr.x]="band.x"
            [attr.width]="band.width"
          />
        }
      } @else {
        <svg:g class="app-no-bands" />
      }
    </ng-template>
  `,
})
class BandReader extends MiraChartLayer {
  protected readonly bands = computed(() => {
    const width = this.#chart.xBandwidth?.()

    if (width === undefined) return null

    return this.#chart
      .xPositions()
      .map((x, index) => ({ index, x: x - width / 2, width }))
  })

  readonly #chart = inject(MiraCartesianContext)
}

// A layer that asks for `MiraCartesianChart` and `MiraChart`, which no chart
// is provided as.
@Component({
  selector: 'app-chart-class-reader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    {
      provide: MiraChartLayer,
      useExisting: forwardRef(() => ChartClassReader),
    },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g
        class="app-chart-class"
        [attr.data-found]="chart !== null"
        [attr.data-base-found]="base !== null"
      />
    </ng-template>
  `,
})
class ChartClassReader extends MiraChartLayer {
  protected readonly chart = inject(MiraCartesianChart, { optional: true })
  protected readonly base = inject(MiraChart, { optional: true })
}

// A layer with HTML of its own in a block, and a template of its own, before
// what it draws (#22): the HTML shows over the svg, the other template isn't
// drawn, and the marked one is.
@Component({
  selector: 'app-html-first',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => HtmlFirst) },
  ],
  template: `
    @if (true) {
      <span class="app-html-label">label</span>
    }
    <ng-template #helper>
      <svg:circle class="app-helper" r="2" />
    </ng-template>
    <ng-template miraLayerContent>
      <svg:rect class="app-html-first" width="5" height="5" />
    </ng-template>
  `,
})
class HtmlFirst extends MiraChartLayer {}

// A layer whose template is in an @if, on while `shown` is.
@Component({
  selector: 'app-toggled',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => Toggled) },
  ],
  template: `
    @if (shown()) {
      <ng-template miraLayerContent>
        <svg:rect class="app-toggled" width="5" height="5" />
      </ng-template>
    }
  `,
})
class Toggled extends MiraChartLayer {
  readonly shown = input(true)
}

// A layer whose template isn't marked.
@Component({
  selector: 'app-unmarked',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => Unmarked) },
  ],
  template: `
    <ng-template>
      <svg:rect class="app-unmarked" width="5" height="5" />
    </ng-template>
  `,
})
class Unmarked extends MiraChartLayer {}

// Layers that count the runs of their template: one reads the plot, the
// other the datum under the pointer. `count()` draws nothing, so the binding
// never changes. Like every layer here, they're OnPush, as the library's own
// are: in dev mode, a layer that isn't is checked again after every round of
// change detection, by the pass that makes sure nothing changed, and
// `count()` would count its template running there.
@Component({
  selector: 'app-plot-reader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => PlotReader) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g [attr.data-left]="chart.plot().left" [attr.data-run]="count()" />
    </ng-template>
  `,
})
class PlotReader extends MiraChartLayer {
  runs = 0

  protected readonly chart = inject(MiraCartesianContext)

  protected count(): null {
    this.runs++

    return null
  }
}

@Component({
  selector: 'app-active-reader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => ActiveReader) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g
        [attr.data-index]="chart.activeIndex()"
        [attr.data-run]="count()"
      />
    </ng-template>
  `,
})
class ActiveReader extends MiraChartLayer {
  runs = 0

  protected readonly chart = inject(MiraCartesianContext)

  protected count(): null {
    this.runs++

    return null
  }
}

// A layer that draws a rect in its place and a circle in the chart's top
// layer, each with a class from its `name`, and has a template between the
// two that neither marker marks.
@Component({
  selector: 'app-raised',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent, MiraTopLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => Raised) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:rect [attr.class]="name() + '-under'" width="5" height="5" />
    </ng-template>
    <ng-template #helper>
      <svg:circle class="app-helper" r="2" />
    </ng-template>
    <ng-template miraTopLayerContent>
      <svg:circle [attr.class]="name() + '-over'" r="2" />
    </ng-template>
  `,
})
class Raised extends MiraChartLayer {
  readonly name = input.required<string>()
}

// A layer that draws only in the chart's top layer.
@Component({
  selector: 'app-top-only',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraTopLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => TopOnly) },
  ],
  template: `
    <ng-template miraTopLayerContent>
      <svg:circle class="app-top-only" r="2" />
    </ng-template>
  `,
})
class TopOnly extends MiraChartLayer {}

// A series that draws as `Raised` does, with classes from its `dataKey`.
@Component({
  selector: 'app-raised-series',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent, MiraTopLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => RaisedSeries) },
    { provide: MiraSeries, useExisting: forwardRef(() => RaisedSeries) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:rect [attr.class]="dataKey() + '-under'" width="5" height="5" />
    </ng-template>
    <ng-template miraTopLayerContent>
      <svg:circle [attr.class]="dataKey() + '-over'" r="2" />
    </ng-template>
  `,
})
class RaisedSeries extends MiraSeries {
  override readonly ownColor = signal('#10b981')
  override readonly color: Signal<string> = this.ownColor
}

// A layer whose top layer template is in an @if, on while `shown` is.
@Component({
  selector: 'app-toggled-top',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraTopLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => ToggledTop) },
  ],
  template: `
    @if (shown()) {
      <ng-template miraTopLayerContent>
        <svg:circle class="app-toggled-top" r="2" />
      </ng-template>
    }
  `,
})
class ToggledTop extends MiraChartLayer {
  readonly shown = input(true)
}

// Layers that count the runs of their templates, as the ones above do: one
// reads the plot in its place and the datum under the pointer in the top
// layer, the other only the plot, in the top layer.
@Component({
  selector: 'app-split-reader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraLayerContent, MiraTopLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => SplitReader) },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:g
        [attr.data-left]="chart.plot().left"
        [attr.data-run]="count('under')"
      />
    </ng-template>
    <ng-template miraTopLayerContent>
      <svg:g
        [attr.data-index]="chart.activeIndex()"
        [attr.data-run]="count('over')"
      />
    </ng-template>
  `,
})
class SplitReader extends MiraChartLayer {
  readonly runs = { under: 0, over: 0 }

  protected readonly chart = inject(MiraCartesianContext)

  protected count(template: 'under' | 'over'): null {
    this.runs[template]++

    return null
  }
}

@Component({
  selector: 'app-top-plot-reader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MiraTopLayerContent],
  providers: [
    { provide: MiraChartLayer, useExisting: forwardRef(() => TopPlotReader) },
  ],
  template: `
    <ng-template miraTopLayerContent>
      <svg:g [attr.data-left]="chart.plot().left" [attr.data-run]="count()" />
    </ng-template>
  `,
})
class TopPlotReader extends MiraChartLayer {
  runs = 0

  protected readonly chart = inject(MiraCartesianContext)

  protected count(): null {
    this.runs++

    return null
  }
}

// The class of what each layer draws, in the order of the svg: the chart
// draws each layer in a <g> of its own, and what it draws in the top layer,
// if anything, in another. A <g> with nothing in it is left out, such as a
// line's in the top layer while no datum is under the pointer.
function drawn(svg: SVGSVGElement): Array<string | null> {
  return Array.from(svg.children).flatMap((outlet) => {
    const shape = outlet.firstElementChild

    return shape ? [shape.getAttribute('class')] : []
  })
}

// The class of each shape that the selector finds, in the order of the svg.
function classesOf(svg: SVGSVGElement, selector: string): Array<string | null> {
  return Array.from(svg.querySelectorAll(selector), (shape) =>
    shape.getAttribute('class'),
  )
}

// The color of each line the svg draws, in order.
function lines(svg: SVGSVGElement): Array<string | null> {
  return Array.from(svg.querySelectorAll('.mira-line-curve'), (curve) =>
    curve.getAttribute('stroke'),
  )
}

function layer<T>({ fixture }: RenderedChart, type: Type<T>): T {
  return fixture.debugElement.query(By.directive(type)).componentInstance
}

describe('MiraChartLayer', () => {
  // Values from 3 to 87: a y scale from 0 to 100.
  const day = [
    { hour: '06', solar: 3, usage: 10 },
    { hour: '12', solar: 87, usage: 40 },
    { hour: '18', solar: 40, usage: 60 },
  ]

  it('is drawn in the order the layers are written, the first at the bottom', async () => {
    const { svg } = await renderChart(
      `
        <mira-line-chart [data]="day">
          <mira-x-axis />
          <mira-line dataKey="solar" />
          <mira-cartesian-grid />
        </mira-line-chart>
      `,
      { day },
    )

    expect(drawn(svg)).toEqual([
      'mira-x-axis',
      'mira-line',
      'mira-cartesian-grid',
    ])
  })

  it('is drawn in its place once it comes into the markup, and no longer once it leaves', async () => {
    const grid = signal(false)
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="day">
          @if (grid()) {
            <mira-cartesian-grid />
          }
          <mira-line dataKey="solar" />
        </mira-line-chart>
      `,
      { day, grid },
    )

    expect(drawn(rendered.svg)).toEqual(['mira-line'])

    grid.set(true)
    await rendered.fixture.whenStable()

    expect(drawn(rendered.svg)).toEqual(['mira-cartesian-grid', 'mira-line'])

    grid.set(false)
    await rendered.fixture.whenStable()

    expect(drawn(rendered.svg)).toEqual(['mira-line'])
  })

  it('is not drawn while it is a hidden series, and drawn in its place once shown', async () => {
    const hidden = signal(true)
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="day">
          <mira-line dataKey="solar" stroke="#d97706" [hidden]="hidden()" />
          <mira-line dataKey="usage" stroke="#3b82f6" />
        </mira-line-chart>
      `,
      { day, hidden },
    )

    expect(lines(rendered.svg)).toEqual(['#3b82f6'])

    hidden.set(false)
    await rendered.fixture.whenStable()

    expect(lines(rendered.svg)).toEqual(['#d97706', '#3b82f6'])
  })

  it('is drawn in its place when it shows as another series hides', async () => {
    // The axis stays drawn: swapping every drawn layer at once works too,
    // but makes Angular log its NG0956 warning.
    const shown = signal('solar')
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="day">
          <mira-x-axis />
          <mira-line
            dataKey="solar"
            stroke="#d97706"
            [hidden]="shown() !== 'solar'"
          />
          <mira-line
            dataKey="usage"
            stroke="#3b82f6"
            [hidden]="shown() !== 'usage'"
          />
        </mira-line-chart>
      `,
      { day, shown },
    )

    expect(lines(rendered.svg)).toEqual(['#d97706'])

    shown.set('usage')
    await rendered.fixture.whenStable()

    expect(lines(rendered.svg)).toEqual(['#3b82f6'])
  })

  it("is drawn only by the chart it's written in, not by one around it", async () => {
    const rendered = await renderChart(
      `
        <mira-line-chart [data]="day" [width]="400" [height]="200">
          <mira-line dataKey="solar" stroke="#d97706" />
          <mira-tooltip>
            <ng-template miraTooltipContent>
              <mira-line-chart [data]="day" [width]="100" [height]="50">
                <mira-line dataKey="usage" stroke="#3b82f6" />
              </mira-line-chart>
            </ng-template>
          </mira-tooltip>
        </mira-line-chart>
      `,
      { day },
    )

    // The tooltip shows the chart in it while the pointer is on a datum.
    await pointAt(rendered, 195, 50)

    const [, inner] = Array.from(
      rendered.fixture.nativeElement.querySelectorAll(
        'svg',
      ) as NodeListOf<SVGSVGElement>,
    )

    expect(lines(rendered.svg)).toEqual(['#d97706'])
    expect(lines(inner)).toEqual(['#3b82f6'])
  })

  // In a 400 by 200 chart without axes: a plot from 10 to 380 across and from
  // 10 to 190 down.
  describe('of your own', () => {
    it("is drawn where the series are, by the chart's plot area and scales", async () => {
      const { svg } = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <mira-line dataKey="solar" />
            <app-target [value]="50" />
          </mira-line-chart>
        `,
        { day },
        [Target],
      )
      const target = svg.querySelector('line.app-target')

      expect(drawn(svg)).toEqual(['mira-line', 'app-target'])
      expect(
        ['x1', 'x2', 'y1', 'y2'].map((name) => target?.getAttribute(name)),
      ).toEqual(['10', '380', '100', '100'])
    })

    it('is drawn again when its input changes', async () => {
      const value = signal(50)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <mira-line dataKey="solar" />
            <app-target [value]="value()" />
          </mira-line-chart>
        `,
        { day, value },
        [Target],
      )

      value.set(25)
      await rendered.fixture.whenStable()

      expect(
        rendered.svg.querySelector('line.app-target')?.getAttribute('y1'),
      ).toBe('145')
    })

    it('is drawn again when a plain @Input changes, as the layer is checked', async () => {
      const value = signal(50)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <mira-line dataKey="solar" />
            <app-plain-target [value]="value()" />
          </mira-line-chart>
        `,
        { day, value },
        [PlainTarget],
      )

      value.set(25)
      await rendered.fixture.whenStable()

      expect(
        rendered.svg.querySelector('line.app-plain-target')?.getAttribute('y1'),
      ).toBe('145')
    })

    it("reads the bands of a chart with bands from the chart's context", async () => {
      const year = ['Jan', 'Feb', 'Mar', 'Apr', 'May'].map((month) => ({
        month,
        solar: 40,
      }))
      const { svg } = await renderChart(
        `
          <mira-bar-chart [data]="year" [width]="400" [height]="200">
            <mira-bar dataKey="solar" />
            <app-band-reader />
          </mira-bar-chart>
        `,
        { year },
        [BandReader],
      )

      // Five bands of 74 across the plot, from 10 to 380.
      expect(
        Array.from(svg.querySelectorAll('rect.app-band'), (rect) => [
          rect.getAttribute('x'),
          rect.getAttribute('width'),
        ]),
      ).toEqual([
        ['10', '74'],
        ['84', '74'],
        ['158', '74'],
        ['232', '74'],
        ['306', '74'],
      ])
    })

    it('finds no bands in a line chart, where each datum is a point', async () => {
      const { svg } = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <mira-line dataKey="solar" />
            <app-band-reader />
          </mira-line-chart>
        `,
        { day },
        [BandReader],
      )

      expect(svg.querySelector('.app-no-bands')).not.toBeNull()
      expect(svg.querySelector('rect.app-band')).toBeNull()
    })

    for (const kind of ['line', 'area', 'bar', 'pie'] as const) {
      it(`isn't given MiraCartesianChart or MiraChart in a ${kind} chart`, async () => {
        const render = kind === 'pie' ? renderPieChart : renderChart
        const { svg } = await render(
          `
            <mira-${kind}-chart [data]="day" [width]="400" [height]="200">
              <app-chart-class-reader />
            </mira-${kind}-chart>
          `,
          { day },
          [ChartClassReader],
        )

        const found = svg.querySelector('.app-chart-class')

        expect(found?.getAttribute('data-found')).toBe('false')
        expect(found?.getAttribute('data-base-found')).toBe('false')
      })
    }

    it('is drawn from its <ng-template miraLayerContent>, whatever comes before it', async () => {
      const { fixture, svg } = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <app-html-first />
          </mira-line-chart>
        `,
        { day },
        [HtmlFirst],
      )
      const overlay: HTMLElement | null = fixture.nativeElement.querySelector(
        '.mira-chart-overlay',
      )

      expect(svg.querySelector('rect.app-html-first')).not.toBeNull()
      expect(svg.querySelector('.app-helper')).toBeNull()
      expect(svg.querySelector('.app-html-label')).toBeNull()
      expect(overlay?.querySelector('.app-html-label')).not.toBeNull()
    })

    it('is drawn while an @if around its template is on', async () => {
      const shown = signal(true)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <app-toggled [shown]="shown()" />
          </mira-line-chart>
        `,
        { day, shown },
        [Toggled],
      )
      const isDrawn = (): boolean =>
        rendered.svg.querySelector('rect.app-toggled') !== null

      expect(isDrawn()).toBeTrue()

      shown.set(false)
      await rendered.fixture.whenStable()

      expect(isDrawn()).toBeFalse()

      shown.set(true)
      await rendered.fixture.whenStable()

      expect(isDrawn()).toBeTrue()
    })

    it("draws nothing from an <ng-template> that miraLayerContent doesn't mark", async () => {
      const { svg } = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <mira-line dataKey="solar" />
            <app-unmarked />
          </mira-line-chart>
        `,
        { day },
        [Unmarked],
      )

      expect(svg.querySelector('rect.app-unmarked')).toBeNull()
      expect(svg.querySelector('.mira-line')).not.toBeNull()
    })
  })

  // Each layer is drawn in a view of its own (#2): it runs again when a
  // signal it reads changes, and not for a change of the chart's or of
  // another layer's.
  describe('change detection', () => {
    const template = `
      <mira-line-chart [data]="day" [width]="400" [height]="200">
        <mira-line dataKey="usage" [hidden]="usageHidden()" />
        <app-plot-reader />
        <app-active-reader />
        <mira-line dataKey="solar" />
      </mira-line-chart>
    `

    function render(usageHidden = signal(false)): Promise<RenderedChart> {
      return renderChart(template, { day, usageHidden }, [
        PlotReader,
        ActiveReader,
      ])
    }

    it('runs a layer again for a new datum under the pointer only if it reads it', async () => {
      const rendered = await render()
      const plot = layer(rendered, PlotReader)
      const active = layer(rendered, ActiveReader)
      const before = { plot: plot.runs, active: active.runs }

      await pointAt(rendered, 195, 50)

      expect(plot.runs).toBe(before.plot)
      expect(active.runs).toBeGreaterThan(before.active)
    })

    it("doesn't run a layer that reads the datum under the pointer again while the pointer stays on that datum", async () => {
      const rendered = await render()
      const active = layer(rendered, ActiveReader)

      await pointAt(rendered, 190, 50)

      const runs = active.runs

      await pointAt(rendered, 200, 50)

      expect(active.runs).toBe(runs)
    })

    it("doesn't run a layer that reads only the plot again when a series before it hides", async () => {
      const usageHidden = signal(false)
      const rendered = await render(usageHidden)
      const plot = layer(rendered, PlotReader)
      const runs = plot.runs

      usageHidden.set(true)
      await rendered.fixture.whenStable()

      expect(lines(rendered.svg).length).toBe(1)
      expect(plot.runs).toBe(runs)
    })
  })

  // What a layer draws from its <ng-template miraTopLayerContent>.
  describe('in the top layer', () => {
    it('is drawn over every layer, the ones written after it too, in the order the layers are written', async () => {
      const { svg } = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <app-raised name="a" />
            <mira-line dataKey="solar" />
            <app-raised name="b" />
          </mira-line-chart>
        `,
        { day },
        [Raised],
      )

      expect(drawn(svg)).toEqual([
        'a-under',
        'mira-line',
        'b-under',
        'a-over',
        'b-over',
      ])
      expect(svg.querySelector('.app-helper')).toBeNull()
    })

    it('takes a <g> of the svg only for a layer that draws there', async () => {
      const { svg } = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <mira-cartesian-grid />
            <mira-x-axis />
            <app-raised name="a" />
          </mira-line-chart>
        `,
        { day },
        [Raised],
      )

      // One for each of the three layers, and one for what the last one
      // draws in the top layer.
      expect(svg.children.length).toBe(4)
    })

    it('is drawn for a layer that draws nothing in its place', async () => {
      const { svg } = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <app-top-only />
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { day },
        [TopOnly],
      )

      expect(classesOf(svg, '.mira-line, .app-top-only')).toEqual([
        'mira-line',
        'app-top-only',
      ])
    })

    it('is not drawn while its layer is a hidden series, and drawn in its place once shown', async () => {
      const hidden = signal(true)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <app-raised-series dataKey="solar" [hidden]="hidden()" />
            <app-raised-series dataKey="usage" />
          </mira-line-chart>
        `,
        { day, hidden },
        [RaisedSeries],
      )

      expect(drawn(rendered.svg)).toEqual(['usage-under', 'usage-over'])

      hidden.set(false)
      await rendered.fixture.whenStable()

      expect(drawn(rendered.svg)).toEqual([
        'solar-under',
        'usage-under',
        'solar-over',
        'usage-over',
      ])
    })

    it('is drawn while an @if around its template is on', async () => {
      const shown = signal(true)
      const rendered = await renderChart(
        `
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <app-toggled-top [shown]="shown()" />
            <mira-line dataKey="solar" />
          </mira-line-chart>
        `,
        { day, shown },
        [ToggledTop],
      )
      const shapes = (): Array<string | null> =>
        classesOf(rendered.svg, '.mira-line, .app-toggled-top')

      expect(shapes()).toEqual(['mira-line', 'app-toggled-top'])

      shown.set(false)
      await rendered.fixture.whenStable()

      expect(shapes()).toEqual(['mira-line'])

      shown.set(true)
      await rendered.fixture.whenStable()

      expect(shapes()).toEqual(['mira-line', 'app-toggled-top'])
    })

    // Each template is drawn in a view of its own, as a layer is: what the
    // layer draws in its place doesn't run again for what its top layer
    // template reads, nor does another layer's top layer template.
    describe('change detection', () => {
      const template = `
        <mira-line-chart [data]="day" [width]="400" [height]="200">
          <mira-line dataKey="usage" [hidden]="usageHidden()" />
          <app-split-reader />
          <app-top-plot-reader />
          <mira-line dataKey="solar" />
        </mira-line-chart>
      `

      function render(usageHidden = signal(false)): Promise<RenderedChart> {
        return renderChart(template, { day, usageHidden }, [
          SplitReader,
          TopPlotReader,
        ])
      }

      it('runs only the templates that read the datum under the pointer again for a new one', async () => {
        const rendered = await render()
        const split = layer(rendered, SplitReader)
        const topPlot = layer(rendered, TopPlotReader)
        const before = { ...split.runs, topPlot: topPlot.runs }

        await pointAt(rendered, 195, 50)

        expect(split.runs.under).toBe(before.under)
        expect(split.runs.over).toBeGreaterThan(before.over)
        expect(topPlot.runs).toBe(before.topPlot)
      })

      it("doesn't run a top layer template that reads only the plot again when a series before it hides", async () => {
        const usageHidden = signal(false)
        const rendered = await render(usageHidden)
        const topPlot = layer(rendered, TopPlotReader)
        const runs = topPlot.runs

        usageHidden.set(true)
        await rendered.fixture.whenStable()

        expect(lines(rendered.svg).length).toBe(1)
        expect(topPlot.runs).toBe(runs)
      })
    })
  })
})
