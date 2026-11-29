# ngx-mira-charts

Composable SVG charts for Angular, built on signals.

A chart is made of parts, put together in the template: the grid, the axes, the cursor and each series, a line or a set of bars, are components written inside the chart. Use the ones you need and leave out the rest. Each takes its settings as inputs, like any other component, so there's no options object to fill in.

> Early days: the versions are 0.x, and the API may change between them.

## What's here

- A line chart: a `<mira-line>` per key of the data, with a dot on each value, straight or along a smooth curve that never overshoots the values. A missing value breaks the line.
- A bar chart: a `<mira-bar>` per key of the data, with a bar for each datum, up from zero or down below it. The bars of several keys stand side by side in each category. A missing value leaves its place empty.
- Axes, a grid, and a cursor at the datum under the pointer: a vertical line, or in a bar chart a band across the category. Each `<mira-line>` marks its value there with a bigger dot.
- The chart fills its container and follows its size.
- Light and dark, after the page's `color-scheme`. The colors are CSS custom properties.
- Signals and OnPush throughout, no zone.js needed. Nothing underneath: no d3, no chart engine.

## Not here (yet)

Area and pie charts, stacked and horizontal bars, a tooltip, a legend, default series colors, animations and keyboard access. The plan is in the [issues](https://github.com/dhutaryan/ngx-mira-charts/issues).

## Installation

```sh
npm install ngx-mira-charts
```

It needs Angular 20.2 or a later 20.x.

## Quick start

```ts
import { Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraCursor,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-visits',
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
  ],
  template: `
    <mira-line-chart [data]="visits">
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="month" />
      <mira-y-axis />
      <mira-line dataKey="views" stroke="#8884d8" />
      <mira-line dataKey="visitors" stroke="#82ca9d" curve="monotone" />
    </mira-line-chart>
  `,
})
export class Visits {
  protected readonly visits = [
    { month: 'Jan', views: 4000, visitors: 2400 },
    { month: 'Feb', views: 3000, visitors: 1398 },
    { month: 'Mar', views: 2000, visitors: 980 },
  ]
}
```

What's inside the chart is drawn in the order it's written, so the first line ends up at the bottom.

A bar chart takes the same parts, with a `<mira-bar>` for each key (import `MiraBarChart` and `MiraBar`):

```html
<mira-bar-chart [data]="visits">
  <mira-cartesian-grid strokeDasharray="3 3" />
  <mira-cursor />
  <mira-x-axis dataKey="month" />
  <mira-y-axis />
  <mira-bar dataKey="views" fill="#8884d8" />
  <mira-bar dataKey="visitors" fill="#82ca9d" />
</mira-bar-chart>
```

Each `<mira-bar>` draws a bar for every datum: here, two bars a month, side by side in the order they're written, views then visitors.

## Components

| Component | Inputs |
| --- | --- |
| `<mira-line-chart>` | `data`, `width`, `height`, `margin`, `ariaLabel` |
| `<mira-bar-chart>` | `data`, `width`, `height`, `margin`, `ariaLabel` |
| `<mira-x-axis>` | `dataKey`, `height` |
| `<mira-y-axis>` | `width`, `tickCount` |
| `<mira-cartesian-grid>` | `horizontal`, `vertical`, `strokeDasharray` |
| `<mira-cursor>` | — |
| `<mira-line>` | `dataKey`, `stroke`, `curve` (`'linear'` or `'monotone'`), `dot`, `activeDot` |
| `<mira-bar>` | `dataKey`, `fill` |

Without `width` and `height`, the chart takes its container's size, with a height of 300px in a container that has none.

## Theming

Set these CSS custom properties anywhere above the chart:

- `--mira-axis-color`: the axes' lines and labels;
- `--mira-grid-color`: the grid;
- `--mira-cursor-color`: the cursor, a line or, in a bar chart, a band in this color at 25% opacity;
- `--mira-background`: what's behind the chart, for the ring around the dot under the pointer. The page's by default: set it where the chart sits on a card of another color.

Unset, they follow the page's `color-scheme`: light by default, dark under `color-scheme: dark`, and the system's under `light dark`. A line's own color is its `stroke`, and a bar's its `fill`.

## License

MIT
