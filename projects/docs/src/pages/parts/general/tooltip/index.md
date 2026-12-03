> It goes in a cartesian chart: the line chart, the area chart or the bar chart, for now.

`<mira-tooltip>` shows the values at the datum under the pointer, in a box beside it: the datum's label along x, then a row for each visible series with a value there, in the order the series are written. Each row shows the series' own value, in a stack too, not the stack's sum. A row has the series' color, its name and the value, as a number in the app's locale (`LOCALE_ID`), with three decimals at most, or three digits of its own below 1: 0.0004 rather than 0. Where no visible series has a value, it doesn't show. Write it anywhere in the chart.

The label is the one the x axis gives the datum: its value under the axis' `dataKey`. In a chart without an x axis, or with one without a `dataKey`, it's the datum's index; a box of your own can show something else.

The box goes beside the datum, past the edge of its band in a bar chart, so it doesn't cover what the pointer is on, and it follows the pointer up and down. It goes right of the datum and below the pointer where it fits, on the other side where it doesn't, and where it fits on neither, it's pressed onto the plot, over the datum. A box bigger than the plot starts at its edge and runs past it.

Point at the charts to see it. Both plot the same sunny day at a home with solar panels, in kW.

{{ NgDocActions.demo("TooltipDemo") }}

## Names

A row calls a series by its `name`: `name="Solar"` on a `<mira-line>` or a `<mira-bar>`. Without one, it shows the series' `dataKey`.

## Colors and size

The box takes the chart's background, and the grid's color for its border, so it suits the chart in a light scheme and a dark one. Its text takes the chart's `color`. CSS custom properties, set anywhere above the tooltip, change the rest:

- `--mira-font-size`: the size of the text, `0.75rem` by default, which the room around it follows; the [legend](/parts/general/legend#colors-and-size) takes it too;
- `--mira-tooltip-background`: the box, `--mira-background` by default;
- `--mira-tooltip-border-color`: its border, `--mira-grid-color` by default.

## A box of your own

Write a template inside the tooltip, an `<ng-template miraTooltipContent>`, and it replaces the whole box, border and background too. The tooltip still places it, and shows it while the datum under the pointer has a value in a visible series. Import `MiraTooltipContent` along with `MiraTooltip`: without it, the template goes unnoticed, and the tooltip shows its own box.

The template's context is typed, so a misspelt field fails the build under `strictTemplates`, which new Angular projects turn on:

- `let-items`: a `TooltipItem` for each visible series with a value at the datum, with its `name`, `dataKey`, `color` and `value`. A `color` from the [palette](/theming#series-colors) is a `var()`: use it in CSS;
- `let-label="label"`: the datum's label along x;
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

HTML in a chart, whatever isn't drawn in its svg, is laid over the svg, in the svg's px, and lets the pointer through to it. So a component of your own can show anything there: inject `MiraCartesianContext`, and `active()` gives you the datum under the pointer, with its index, its x and its label, or null while the pointer is off the plot. It's stacked within the chart: a `z-index` in it doesn't lift it over the page around, so a menu that has to show over the page is better in a popover or an overlay. To draw in the svg itself, write a [layer of your own](/parts/cartesian/layers).
