> In a pie chart, it shows the name under the pointer and a row for each pie: [In a pie chart](/parts/general/tooltip#in-a-pie-chart).

`<mira-tooltip>` shows the values at the datum under the pointer, in a box beside it: the datum's label, then a row for each visible series with a value there, in the order the series are written. Each row shows the series' own value, in a stack too, not the stack's sum. A row has the series' color, its name and the value, as a number in the app's locale (`LOCALE_ID`), with three decimals at most, or three digits of its own below 1: 0.0004 rather than 0. Where no visible series has a value, it doesn't show. Write it anywhere in the chart.

The label is the one the x axis gives the datum: its value under the axis' `dataKey`, or in a [horizontal bar chart](/charts/bar-chart/horizontal-bars), the one the y axis gives it. In a chart without an x axis, or with one without a `dataKey`, it's the datum's index; a box of your own can show something else. On a [number axis](/parts/cartesian/axes#numbers-along-x), it's the value as the axis' `labelFormat` writes it, or else its `tickFormat`, or else as a number in the app's locale, as a row's value is.

The box goes beside the datum, past the edge of its band in a bar chart, so it doesn't cover what the pointer is on, and it follows the pointer up and down. It goes right of the datum and below the pointer where it fits, on the other side where it doesn't, and where it fits on neither, it's pressed onto the plot, over the datum. In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), the other way round: it goes below the datum's band, or above it, and follows the pointer left and right. A box bigger than the plot starts at its edge and runs past it.

Point at the charts to see it. Both plot the same sunny day at a home with solar panels, in kW.

{{ NgDocActions.demo("TooltipDemo") }}

## Names

A row calls a series by its `name`: `name="Solar"` on a `<mira-line>` or a `<mira-bar>`. Without one, it shows the series' `dataKey`.

## In a pie chart

In a pie chart, the tooltip shows the datum whose slice is under the pointer: its name at the top, then a row for each pie with a slice for it, named by the pie's `name`, or its `dataKey` without one, in the datum's color. The box goes beside the pie, on the slice's side, so it doesn't cover the pie: right of it for a slice in its right half, left for one in its left half, and level with the slice's middle on the pie's edge, above it for a slice in the upper half and below for one in the lower. Where it doesn't fit there, it goes on the other side, and where it fits on neither, it's pressed onto the room the chart's margin leaves, at the edge on the slice's side. It stays put as the pointer moves about the slice.

{{ NgDocActions.demo("TooltipPieDemo") }}

A box of your own gets the same context there: the name as `label`, a `TooltipItem` for each pie with a slice for the datum, and the datum and its index.

## Colors and size

The box takes the chart's background, and the grid's color for its border, so it suits the chart in a light scheme and a dark one. Its text takes the chart's `color`. CSS custom properties, set anywhere above the tooltip, change the rest:

- `--mira-font-size`: the size of the text, `0.75rem` by default, which the room around it follows; the [legend](/parts/general/legend#colors-and-size) takes it too;
- `--mira-tooltip-background`: the box, `--mira-background` by default;
- `--mira-tooltip-border-color`: its border, `--mira-grid-color` by default.

## A box of your own

Write a template inside the tooltip, an `<ng-template miraTooltipContent>`, and it replaces the whole box, border and background too. The tooltip still places it, and shows it while the datum under the pointer has a value in a visible series. Import `MiraTooltipContent` along with `MiraTooltip`: without it, the template goes unnoticed, and the tooltip shows its own box.

The template's context is typed, so a misspelt field fails the build under `strictTemplates`, which new Angular projects turn on:

- `let-items`: a `TooltipItem` for each visible series with a value at the datum, with its `name`, `dataKey`, `color` and `value`. A `color` from the [palette](/theming#series-colors) is a `var()`: use it in CSS;
- `let-label="label"`: the datum's label;
- `let-datum="datum"` and `let-index="index"`: the datum itself, and its index in the data. The datum is typed as any row: read a field of yours as `$any(datum).solar`, or in a method that knows your row's type.

The values come as numbers, for you to format: here with Angular's `number` pipe and a unit.

{{ NgDocActions.demo("TooltipTemplateDemo") }}

## The same box in every chart

Wrap the tooltip and your template in a component of your own, and write that in each chart:

```ts
import { Component } from '@angular/core'
import { MiraTooltip, MiraTooltipContent } from 'ngx-mira-charts'

@Component({
  selector: 'app-tooltip',
  imports: [MiraTooltip, MiraTooltipContent],
  template: `
    <mira-tooltip>
      <ng-template miraTooltipContent let-items let-label="label">
        <!-- your box -->
      </ng-template>
    </mira-tooltip>
  `,
})
export class AppTooltip {}
```

```html
<mira-line-chart [data]="day">
  …
  <app-tooltip />
</mira-line-chart>
```

HTML in a chart, whatever isn't drawn in its svg, is laid over the svg, in the svg's px, and lets the pointer through to it. So a component of your own can show anything there: inject `MiraCartesianContext`, and `active()` gives you the datum under the pointer, with its index, its x as `position`, its y in a horizontal bar chart, and its label, or null while the pointer is off the plot. In a pie chart, inject `MiraPieContext`: its `active()` gives the datum whose slice is under the pointer, with its name and the middle of its slice. It's stacked within the chart: a `z-index` in it doesn't lift it over the page around, so a menu that has to show over the page is better in a popover or an overlay. To draw in the svg itself, write a [layer of your own](/parts/cartesian/layers).
