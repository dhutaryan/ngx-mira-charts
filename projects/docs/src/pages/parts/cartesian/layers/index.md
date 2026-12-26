> This page is about a chart with an x and a y axis: the line chart, the area chart and the bar chart. A layer goes in a pie chart too, and injects `MiraPieContext` there: [Something in the hole](/charts/pie-chart/donuts-and-rings#something-in-the-hole).

A layer of your own draws in the chart's svg, among the library's parts: a line at a target, a band to mark, a sign at each datum. It's a component of yours, written in the chart like any part, and the chart draws the parts in the order they're written, so the first one ends up at the bottom.

## A layer

Three things make a component a layer:

1. It extends `MiraChartLayer`, and provides itself under it.
2. What it draws is an `<ng-template miraLayerContent>` in its template, as `svg:` elements. Import `MiraLayerContent`: without it, the template goes unnoticed, and the layer draws nothing in its place.
3. It injects `MiraCartesianContext`, for where to draw: the plot area, the scales, the x of each datum, the data, and the datum under the pointer.

Here's the smallest one, a line across the plot at a value:

```ts
import {
  Component,
  computed,
  forwardRef,
  inject,
  input,
} from '@angular/core'
import {
  MiraCartesianContext,
  MiraChartLayer,
  MiraLayerContent,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-target-line',
  imports: [MiraLayerContent],
  providers: [
    {
      provide: MiraChartLayer,
      useExisting: forwardRef(() => TargetLine),
    },
  ],
  template: `
    <ng-template miraLayerContent>
      <svg:line
        stroke="currentColor"
        [attr.x1]="chart.plot().left"
        [attr.x2]="chart.plot().left + chart.plot().width"
        [attr.y1]="y()"
        [attr.y2]="y()"
      />
    </ng-template>
  `,
})
export class TargetLine extends MiraChartLayer {
  readonly value = input.required<number>()

  protected readonly chart = inject(MiraCartesianContext)
  protected readonly y = computed(() =>
    this.chart.yScale()(this.value()),
  )
}
```

Write it in the chart after what it goes over, as `<app-target-line [value]="1.5" />`. A layer can work out what it draws from the chart's data, too: here the blue line is what a home uses over a sunny day, in kW, and the dashed one marks its average. It goes while the series of its key is hidden: click usage in the legend. Its whole code is in the demo:

{{ NgDocActions.demo("LayerAverageDemo") }}

The layer's template runs again when a signal it reads changes, as when the chart resizes or its data changes, or when your component is checked, as on a new input. Keep what it reads in signals, or call `markForCheck()` when that changes.

## What a layer draws by

Each value of `MiraCartesianContext` is a signal, and its places are in px within the chart's svg:

- `size()`: the size the chart draws at, its `width` and `height`;
- `plot()`: where the series are drawn, its `left`, `top`, `width` and `height`;
- `yScale()`: maps a value to its y, as `yScale()(value)`. It spans the values of the visible series measured on the left, as every series is unless it says `yAxis="right"`, stacked where they share a `stackId`, and zero, unless its axis [leaves it out](/parts/cartesian/axes#without-zero), rounded out to round ticks, or runs between the ends its axis is [given](/parts/cartesian/axes#a-range-of-your-own). A value past either end maps past the plot: a target above the top one is drawn outside it, unless your layer leaves it out. Its `ticks` are the y axis' ticks, each with its `value` and its `offset`, the y: a tick at zero alone where the values are all zero, and none without values, unless the axis is given its ends; its `domain` is the values at its two ends, and its `invert` gives the value at a y. In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), it lays out the data instead, as `xScale()` does on categories, and its `type` is `'category'`: see [In a horizontal chart](/parts/cartesian/layers#in-a-horizontal-chart);
- `rightYScale()`: the same for the series measured on [a second y axis](/parts/cartesian/axes#a-second-y-axis), on the right, with zero at the same height as on `yScale()`, [where there's room for it](/parts/cartesian/axes#zero-at-one-height). While no series is measured on the right, it places values as `yScale()` does, so a layer can read it in any chart, unless the right axis is given both ends of its own. A series' `yAxis()` says which side it's measured on: a layer that marks a series' values places them with `series.yAxis() === 'right' ? rightYScale() : yScale()`;
- `xScale()`: maps a datum's index to its x, as `xScale()(index)`, with a tick at each datum, its `value` the index, or at every second, third… where the x axis' labels would [run into each other](/parts/cartesian/axes#labels-that-fit). Its `invert` gives the index at an x, with a fraction; the datum under the pointer is `activeIndex()`. On a [number axis](/parts/cartesian/axes#numbers-along-x), it takes a value instead, as the data have under the axis' `dataKey`, and its ticks are the axis' ticks: its `type`, `'category'` or `'number'`, tells which. `positions()` has each datum's x either way. In a horizontal bar chart, it places the values, as `yScale()` does in other charts;
- `positions()`: the x of each datum, its y in a horizontal bar chart, or null for one with no number or date under the x axis' `dataKey` on a number axis, and `labels()` its label, the tooltip's title, as the axis' [`labelFormat`](/parts/cartesian/axes#formats) writes it, or else its `tickFormat`. A datum past the [ends](/parts/cartesian/axes#along-x) a number axis is given has its x past the plot, where the chart draws nothing: leave it out too. A datum's index is where its label is: `labels().indexOf('Jul')`;
- `bandwidth?.()`: the width of each datum's band in a bar chart, its height in a horizontal one, and undefined in a line or an area chart;
- `data()`, `series()` and `visibleSeries()`: the rows, the series, and the series that aren't hidden;
- `spans()`: where each visible series' values sit, along y, or along x in a horizontal bar chart, a map from each series of `visibleSeries()` to a `Span` per datum: its `value`, the `start` it rests on, zero or the end of the values before it in its stack, on its side, and its `end`, for its side's scale to place. A span is null where a series alone has no value, and throughout for a series in a stack with no value at all; where a series in a stack has no value, its span has a null `value` and no height. A hidden series has no entry;
- `palette()`: the color the [palette](/theming#series-colors) gives each series without a color of its own, a map from the series to a `var()`. Hidden series keep theirs; a series with a color of its own has no entry;
- `active()`: the datum under the pointer, with its `index`, its row as `datum`, its x as `position`, its y in a horizontal bar chart, and its `label`, or null; `activeIndex()` is its index alone;
- `pointer()`: where the pointer last moved over the svg, or null once it's left; where a finger lifted, until [a tap outside the chart](/touch). In your layer's own handler of a `pointerdown`, a `pointermove` or a `pointerup`, it's where that event is.

The API reference of `MiraCartesianContext` has each of them in full.

## In a bar chart

A bar chart has a band per datum, as wide as `bandwidth()` and centered on the datum's x. This layer marks the band of the month it's given, `<app-band-mark label="Jul" />`, the sunniest, which it finds among `labels()`. Written first, it's drawn under the grid and the bars; amber is what the panels make, blue what the home uses, in kWh:

{{ NgDocActions.demo("LayerBandDemo") }}

In a line or an area chart, where each datum is a point, the layer finds no bands and draws nothing.

## In a horizontal chart

A [horizontal bar chart](/charts/bar-chart/horizontal-bars) lays its data out down y and places their values along x, and its scales follow: `yScale()` lays out the data, with its `type` `'category'`, and `xScale()` places the values. `positions()`, `bandwidth()` and the active datum's `position` go down y there. A layer that marks a value tells which way it goes by the y scale's `type`. Here the target line from the top of the page goes both ways: a `line` in place of its `y`, down the plot at the value in a horizontal chart and across it in any other, and its template binds `line().x1` and the rest:

```ts
protected readonly line = computed(() => {
  const { left, top, width, height } = this.chart.plot()

  if (this.chart.yScale().type === 'category') {
    const x = this.chart.xScale()(this.value())

    return { x1: x, x2: x, y1: top, y2: top + height }
  }

  const y = this.chart.yScale()(this.value())

  return { x1: left, x2: left + width, y1: y, y2: y }
})
```

## Over every layer

The chart draws its layers in the order they're written, and then, over them all, its top layer: what each layer puts in an `<ng-template miraTopLayerContent>`, in the same order. The bigger dot a line or an area puts on its value under the pointer is drawn there, over the lines and the fills of the series written after it. A layer of yours can draw there too, with its `<ng-template miraLayerContent>` or without one: import `MiraTopLayerContent`.

Here a target written before the usage line draws its dashed line under it, and its label in the top layer, at its right end, over the usage line where it crosses the target:

{{ NgDocActions.demo("LayerTopDemo") }}

In the top layer, the order is still the one the layers are written in: what a layer draws there goes over the bigger dots of the series written before it, and under those of the series written after it. Only HTML laid over the svg, such as the tooltip, goes over the whole top layer.

Like any shape in the svg, what you draw in the top layer takes the pointer from the shapes under it. The chart follows the pointer either way, as it listens on its svg, but a shape of yours under it that takes clicks or drags wouldn't get them: give what you draw there `pointer-events: none`, as the label here has, and the bigger dots too.

## HTML of your own

What a component of yours shows in HTML in the chart, and the rest of a layer's template, is laid over the svg from its top left corner, in the svg's px, as the [tooltip](/parts/general/tooltip#the-same-box-in-every-chart) is. It lets the pointer through to the svg: give what takes clicks `pointer-events: auto`.

## Where to write it

Write a layer right in the chart, as one of its parts; in an `@if` there, it's drawn while the `@if` is on. Wrapped in an element, or in a component of yours, it isn't drawn: the chart looks for its layers among its own content only.
