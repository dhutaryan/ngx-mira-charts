**ngx-mira-charts** is a library of SVG charts for Angular, built on signals. A chart is put together in your template, from parts: the axes, the grid, the cursor, the tooltip, the legend, and a `<mira-line>` or a `<mira-bar>` for each series, or a `<mira-pie>` for each pie. Each part takes its settings as inputs, like any other component.

> Early days: the versions are 0.x, and the API may change between them.

## The problem: a chart as configuration

Many chart libraries describe a chart in configuration objects, and the Angular wrappers around Chart.js, ECharts or Highcharts bind them to a single element. The series, the axes and their styles are keys nested inside. To add a line, you find the right array in an object, and to see what a chart draws, you read code rather than the template.

## Why this library

1. **Composed in the template.** Each part of a chart is an element: write the ones you need and leave out the rest. A second `<mira-bar>` makes grouped bars, and a `stackId` on each stacks them, with nothing to set on the chart and no list of series to keep.

2. **Your rows, in their own shape.** A chart takes an array of plain objects, and each series reads its values by `dataKey`, so there's no structure to convert your data to. The values must be numbers, though: a string, even `'42'`, is left out.

3. **Angular all the way down.** Standalone components with signal inputs, OnPush throughout, with zone.js or without it.

4. **Small.** No d3 and no chart engine: the scales, the ticks and the curves are the library's own code, with no runtime dependencies beyond `tslib`.

It's deliberately focused: a few kinds of chart, drawn in SVG. If you need many kinds of chart today, or canvas for very large data, a chart engine such as ECharts is the better pick. If you want charts that read like the rest of your templates, this is for you.

## At a glance

- 📈 [Line charts](/charts/line-chart/overview): straight or smooth lines, with a dot on each value
- 📊 [Bar charts](/charts/bar-chart/overview): one series, or several side by side, standing up or [lying across](/charts/bar-chart/horizontal-bars)
- ⛰️ [Area charts](/charts/area-chart/overview): filled to zero, with a gradient if you like, and lines among them
- 🥧 [Pie charts](/charts/pie-chart/overview): a slice per datum, in a pie, a donut or rings
- 🥞 Stacks: [bars](/charts/bar-chart/stacked-bars), [areas](/charts/area-chart/stacked-areas) or [lines](/charts/line-chart/overview#stacked-lines) that share a `stackId` stand on each other, above zero and below
- ↕️ Values below zero, and gaps where a value is missing, or [lines that run on over them](/charts/line-chart/missing-values#running-on-over-the-gaps)
- 🧭 [Axes](/parts/cartesian/axes), a [grid](/parts/cartesian/grid) and a [cursor](/parts/cartesian/cursor) at the datum under the pointer
- ↔️ [Axis labels with room between them](/parts/cartesian/axes#labels-that-fit): on a narrow chart, every second or third one, or fewer round values
- 🕒 [Numbers and dates along x](/parts/cartesian/axes#numbers-along-x): each datum at its value, with ticks of your own
- 🔤 [Formats of your own](/parts/cartesian/axes#formats): units, currencies and dates on the axes, and in the [tooltip](/parts/general/tooltip#values) along with them
- 📏 [A second y axis](/parts/cartesian/axes#a-second-y-axis), on the right, for a measure of another size, with zero at the same height on both
- 🎚️ [A range of your own](/parts/cartesian/axes#a-range-of-your-own) on an axis: from 0 to 100 whatever the data, without zero, or one day out of a month
- 💬 A [tooltip](/parts/general/tooltip) with each series' value there, or each pie's in a pie chart, or a box of your own
- 🏷️ A [legend](/parts/general/legend) along any edge of the chart or anywhere on the page, which can hide or show a series, or a pie chart's name, on a click
- 🧱 [Layers of your own](/parts/cartesian/layers): draw in the chart's svg, by its plot area and scales
- 👆 [Touch screens](/touch): a tap or a sideways drag marks a datum, the page scrolls as ever, and a chart wider than the screen scrolls in its box
- 📐 [Sizing](/sizing): a chart fills its container and follows its size, or takes a fixed width and height
- 🎨 [Theming](/theming): light and dark, and a palette for the series, with the colors as CSS custom properties
- 🖥️ [Server rendering](/sizing#before-its-measured): a chart draws at a set size until the browser can measure it
- 🎞️ [Animations](/animations): lines draw in, areas open, bars grow and pies sweep in as they come, and series and slices move to their new values; off with one input, and nothing moves for readers who ask for reduced motion

Not here yet: stacks that add up to 100% and keyboard access to the data. The plan is in the [issues](https://github.com/dhutaryan/ngx-mira-charts/issues).

## A quick taste

A day at a home with solar panels: what the panels make, and what the home uses.

```ts
import { Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraCursor,
  MiraLine,
  MiraLineChart,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-solar-chart',
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    MiraTooltip,
  ],
  template: `
    <mira-line-chart [data]="day" ariaLabel="Solar output and usage, kW">
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-line
        dataKey="solar"
        name="Solar"
        stroke="#d97706"
        curve="monotone"
      />
      <mira-line dataKey="usage" name="Usage" stroke="#3b82f6" />
      <mira-tooltip />
    </mira-line-chart>
  `,
})
export class SolarChart {
  // What the panels make and what the home uses, in kW.
  protected readonly day = [
    { hour: '08:00', solar: 1.6, usage: 1.4 },
    { hour: '10:00', solar: 3.2, usage: 0.8 },
    { hour: '12:00', solar: 4.1, usage: 1.1 },
    { hour: '14:00', solar: 3.6, usage: 0.9 },
    { hour: '16:00', solar: 2.1, usage: 1.2 },
    { hour: '18:00', solar: 0.6, usage: 2.3 },
  ]
}
```

Parts are drawn in the order they're written, so the grid goes first and the lines over it, and the bigger dot that marks the value under the pointer over all the lines; the tooltip is laid over the svg, wherever it's written.

A bar chart takes the same parts. Write `<mira-bar-chart>` instead, and a `<mira-bar>` for each series, with its color as `fill`, or without one for a color from the palette (import `MiraBarChart` and `MiraBar`):

```html
<mira-bar-chart [data]="day" ariaLabel="Solar output and usage, kW">
  <mira-cartesian-grid strokeDasharray="3 3" />
  <mira-cursor />
  <mira-x-axis dataKey="hour" />
  <mira-y-axis />
  <mira-bar dataKey="solar" name="Solar" fill="#d97706" />
  <mira-bar dataKey="usage" name="Usage" fill="#3b82f6" />
  <mira-tooltip />
</mira-bar-chart>
```

Ready to try it? Head to [Installation](/installation) to add it to your project.
