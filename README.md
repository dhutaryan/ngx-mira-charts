# ngx-mira-charts

[![npm version](https://img.shields.io/npm/v/ngx-mira-charts.svg)](https://www.npmjs.com/package/ngx-mira-charts) [![license](https://img.shields.io/npm/l/ngx-mira-charts.svg)](https://github.com/dhutaryan/ngx-mira-charts/blob/main/LICENSE) [![docs](https://img.shields.io/badge/docs-ngx--mira--charts-blue)](https://dhutaryan.github.io/ngx-mira-charts/)

Composable SVG charts for Angular, built on signals. A chart is put together in your template, from parts: the axes, the grid, the cursor, the tooltip, the legend, and a `<mira-line>` or a `<mira-bar>` for each series, or a `<mira-pie>` for each pie. Each part takes its settings as inputs, so there's no options object to fill in.

> Early days: the versions are 0.x, and the API may change between them.

## Why this one

- 🧩 **Composed in the template.** Write the parts you need and leave out the rest. A second `<mira-bar>` makes grouped bars, and a `stackId` on each stacks them, with nothing to set on the chart.
- 📋 **Your rows, in their own shape.** A chart takes an array of plain objects, and each series reads its values by `dataKey`. The values must be numbers: a string, even `'42'`, is left out.
- 🅰️ **Angular all the way down.** Standalone components with signal inputs, OnPush throughout, with zone.js or without it.
- 🪶 **Small.** No d3 and no chart engine, and no runtime dependencies beyond `tslib`.

## Features

- 📈 Line charts: straight or smooth lines, with a dot on each value
- 📊 Bar charts: one series, or several side by side, standing up or lying across
- ⛰️ Area charts: filled to zero, with a gradient if you like, and lines among them
- 🥧 Pie charts: a slice per datum, in a pie, a donut or rings
- 🥞 Stacks: bars, areas or lines that share a `stackId` stand on each other, above zero and below
- ↕️ Values below zero, and gaps where a value is missing, or lines that run on over them
- 🧭 Axes, a grid and a cursor at the datum under the pointer
- ↔️ Axis labels with room between them: on a narrow chart, every second or third one, or fewer round values
- 🕒 Numbers and dates along x: each datum at its value, with ticks of your own
- 🔤 Formats of your own: units, currencies and dates on the axes, and in the tooltip along with them
- 📏 A second y axis, on the right, for a measure of another size, with zero at the same height on both
- 🎚️ A range of your own on an axis: from 0 to 100 whatever the data, without zero, or one day out of a month
- 💬 A tooltip with each series' value there, or each pie's in a pie chart, or a box of your own
- 🏷️ A legend along any edge of the chart or anywhere on the page, which can hide or show a series, or a pie chart's name, on a click
- 🧱 Layers of your own, drawn in the chart's svg by its plot area and scales
- 👆 Touch screens: a tap or a sideways drag marks a datum, the page scrolls as ever, and a chart wider than the screen scrolls in its box
- 📐 A chart fills its container and follows its size, or takes a fixed width and height
- 🎨 Light and dark, and a palette for the series, with the colors as CSS custom properties
- 🖥️ Server rendering, at a set size until the browser can measure the chart
- 🎞️ Animations: lines draw in, areas open, bars grow and pies sweep in as they come, and series and slices move to their new values; off with one input, and nothing moves for readers who ask for reduced motion

## Not here (yet)

Stacks that add up to 100% and keyboard access to the data. The plan is in the [issues](https://github.com/dhutaryan/ngx-mira-charts/issues).

## Installation

```bash
npm install ngx-mira-charts
```

Requires **Angular 20.2** or a later 20.x (peer dependencies `@angular/core` and `@angular/common`).

## Quick start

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
  // What a home's solar panels make and what the home uses, in kW.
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

Parts are drawn in the order they're written, so the grid goes first and the lines over it, and the bigger dot that marks the value under the pointer over all the lines; the tooltip is laid over the svg, wherever it's written. For a bar chart, write `<mira-bar-chart>` instead, and a `<mira-bar>` for each series, with its color as `fill`, or without one for a color from the palette (import `MiraBarChart` and `MiraBar`):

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

## Documentation

📖 **[Read the docs](https://dhutaryan.github.io/ngx-mira-charts/)**: guides, live demos and the API reference.

## License

[MIT](https://github.com/dhutaryan/ngx-mira-charts/blob/main/LICENSE)
