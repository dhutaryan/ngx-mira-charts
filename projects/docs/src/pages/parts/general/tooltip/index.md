> In a pie chart, it shows the name under the pointer and a row for each pie: [In a pie chart](/parts/general/tooltip#in-a-pie-chart).

`<mira-tooltip>` shows the values at the datum under the pointer, in a box beside it: the datum's label, then a row for each visible series with a value there, in the order the series are written. Each row shows the series' own value, in a stack too, not the stack's sum. A row has the series' color, its [name](/parts/general/tooltip#names) and the [value](/parts/general/tooltip#values). Where no visible series has a value, it doesn't show. Write it anywhere in the chart.

The label is the one the x axis gives the datum: its value under the axis' `dataKey`, or without one, its index, as the axis' [`labelFormat`](/parts/cartesian/axes#formats) writes it, or else its `tickFormat`. Without either, it's the value as it is, and on a [number axis](/parts/cartesian/axes#numbers-along-x), a number in the app's locale. In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), the y axis gives it, by its `dataKey` and its `tickFormat`. In a chart without that axis, it's the datum's index; a box of your own can show something else.

The box goes beside the datum, past the edge of its band in a bar chart, so it doesn't cover what the pointer is on, and it follows the pointer up and down. It goes right of the datum and below the pointer where it fits, on the other side where it doesn't, and where it fits on neither, it's pressed onto the plot, over the datum. In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), the other way round: it goes below the datum's band, or above it, and follows the pointer left and right. A box bigger than the plot starts at its edge and runs past it, without widening the page.

Point at the charts to see it, or tap them on a [touch screen](/touch). Both plot the same sunny day at a home with solar panels, in kW.

{{ NgDocActions.demo("TooltipDemo") }}

## Names

A row calls a series by its `name`: `name="Solar"` on a `<mira-line>` or a `<mira-bar>`. Without one, it shows the series' `dataKey`.

## Values

A value is written as the axis it's measured on writes its labels, with the axis' [`tickFormat`](/parts/cartesian/axes#formats): a y axis in kWh makes the tooltip say kWh too, and with [a second y axis](/parts/cartesian/axes#a-second-y-axis), each row has the unit of its own. A single y axis, on either side, writes the values of every series, unless they're measured on both sides: then it writes those of its own. In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), the x axis marks the values, so its `tickFormat` writes them.

Where that's too coarse, or the chart has no such axis, give the series a `valueFormat`, a function of yours as `tickFormat` is, which goes before it. Here the axis writes 4K, enough at a tick, but not for a value. Point at 2022, when the home used 3,980 kWh:

{{ NgDocActions.demo("TooltipFormatDemo") }}

```ts
protected readonly compact = new Intl.NumberFormat('en', {
  notation: 'compact',
}).format

protected readonly kwh = (value: number) =>
  `${value.toLocaleString('en')} kWh`
```

```html
<mira-y-axis [tickFormat]="compact" />
<mira-bar dataKey="usage" [valueFormat]="kwh" />
```

Without a format, a value is a number in the app's locale (`LOCALE_ID`), with three decimals at most, or three digits of its own below 1: 0.0004 rather than 0.

## In a pie chart

In a pie chart, the tooltip shows the datum whose slice is under the pointer: its name at the top, then a row for each pie with a slice for it, named by the pie's `name`, or its `dataKey` without one, in the datum's color. A pie has no axis to take a format from, so it writes its values with a `valueFormat` of its own, here in kWh, or without one, as numbers. The box goes beside the pie, on the slice's side, so it doesn't cover the pie: right of it for a slice in its right half, left for one in its left half, and level with the slice's middle on the pie's edge, above it for a slice in the upper half and below for one in the lower. Where it doesn't fit there, it goes on the other side, and where it fits on neither, it's pressed onto the room the chart's margin leaves, at the edge on the slice's side. It stays put as the pointer moves about the slice.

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

- `let-items`: a `TooltipItem` for each visible series with a value at the datum, with its `name`, its `dataKey`, its `color`, its `value`, and its `formattedValue`, the value as the tooltip's own box writes it. A `color` from the [palette](/theming#series-colors) is a `var()`: use it in CSS;
- `let-label="label"`: the datum's label;
- `let-datum="datum"` and `let-index="index"`: the datum itself, and its index in the data. The datum is typed as any row: read a field of yours as `$any(datum).solar`, or in a method that knows your row's type.

A `value` is a number, for you to format, here with Angular's `number` pipe and a unit. A `formattedValue` is the text ready to show, in the format of the axis or the series.

{{ NgDocActions.demo("TooltipTemplateDemo") }}

## The same box in every chart

Wrap the tooltip and your template in a component of your own, and write that in each chart. The box doesn't have to know what each chart measures: `formattedValue` comes with the unit the chart gives it.

```ts
import { Component } from '@angular/core'
import { MiraTooltip, MiraTooltipContent } from 'ngx-mira-charts'

@Component({
  selector: 'app-tooltip',
  imports: [MiraTooltip, MiraTooltipContent],
  template: `
    <mira-tooltip>
      <ng-template miraTooltipContent let-items let-label="label">
        <div class="box">
          <b>{% raw %}{{ label }}{% endraw %}</b>
          @for (item of items; track item.dataKey) {
            <div>{% raw %}{{ item.name }}: {{ item.formattedValue }}{% endraw %}</div>
          }
        </div>
      </ng-template>
    </mira-tooltip>
  `,
  styles: `
    .box {
      padding: 8px;
      border: 1px solid;
      background: Canvas;
    }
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
