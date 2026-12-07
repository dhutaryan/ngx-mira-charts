> In a pie chart, it lists the names of the data: [In a pie chart](/parts/general/legend#in-a-pie-chart).

`<mira-legend>` lists the chart's series, in the order they're written, each with an icon in its color and its name, as a list to read: `name="Solar"` on a `<mira-line>`, a `<mira-bar>` or a `<mira-area>`, or the series' `dataKey` without one. A line is marked with a stretch of line, and bars and areas with a square. Write it in the chart, as one of its parts: it goes along the chart's bottom edge, and the plot leaves it room, as it does for the axes, while the chart stays as big as it is. The chart finds it only there, as it does its axes: a legend inside another element or a component of yours gets no room, and lies over the x axis.

{{ NgDocActions.demo("LegendDemo") }}

## Hiding a series

A `toggleable` legend makes each item a button: a click on it, or Enter or Space, hides its series, and another shows it again.

```html
<mira-legend toggleable />
```

The chart then fits its y axis to the series that are left, the bars that are left share the band, and the tooltip leaves the hidden series out. The item stays, grayed and struck through, and screen readers hear it as a toggle button, pressed while its series shows. A legend to read shows a series your app hides the same way, and there screen readers and the keyboard skip it, as the chart doesn't draw it.

The state is the series' own `hidden`. Write `[hidden]="true"` to start with a series hidden, or bind it both ways, `[(hidden)]`, to keep it in your app: a click in the legend then sets your signal, and your signal sets the legend. Here solar starts hidden, and the button and the legend both toggle it: the y axis fits usage alone until solar shows again.

{{ NgDocActions.demo("LegendHiddenDemo") }}

An app that sets the state itself as well should bind it both ways: a one-way binding takes effect only when its own value changes, so after a click in the legend, setting the value it last set does nothing.

## In a pie chart

In a pie chart, the legend lists the names of the data, each once, in the order they first come, with a square in each name's color, as the pie chart's [Names](/charts/pie-chart/overview#names) says. Toggleable, it hides a name on a click: its slices go from every pie, and the others close up to fill the circle.

The state is the chart's `hiddenNames`, a list of names. Write `[hiddenNames]="['Car']"` to start with a name hidden, or bind it both ways, `[(hiddenNames)]`, to keep it in your app: a click in the legend then sets your signal, and your signal sets the legend. Here the car starts hidden, and the button and the legend both toggle it.

{{ NgDocActions.demo("LegendPieDemo") }}

The rest works as in any chart: a `position`, items of your own, and a legend out of the chart, which names a pie chart with `for` too.

## Position

`position` puts the legend along another edge: `'bottom'` by default, `'top'`, `'right'` or `'left'`. Along the top or the bottom, the items go in rows, centered, as many as they take. Up a side, they go in a column in the middle of the chart's height, at most 40% of its width wide, where a longer name wraps.

{{ NgDocActions.demo("LegendPositionDemo") }}

Left and right are the sides the chart is drawn with: in a page that runs right to left, the legend stays on the side you name, as the y axis stays on the left. A legend on a side leaves the plot no room on the server: its width is known only once the browser lays it out.

## Colors and size

The legend's text takes the `color` around it. Two CSS custom properties, set anywhere above the legend, change the rest:

- `--mira-font-size`: the size of the text, `0.75rem` by default, which the room around it follows; the tooltip takes it too;
- `--mira-legend-inactive-color`: a hidden series' item, `--mira-axis-color` by default. Keep it readable against the background: in a toggleable legend, a hidden series' item still takes a click.

## Items of your own

Write a template inside the legend, an `<ng-template miraLegendItemContent>`, and it shows in each item instead of the icon and the name. The item stays the legend's: in a toggleable legend, the click and the keys stay the same, and screen readers still hear a toggle button, pressed while its series shows. A hidden series' item takes the gray, which your template can keep, or set a look of its own from `item.hidden`. Import `MiraLegendItemContent` along with `MiraLegend`: without it, the template goes unnoticed, and the legend shows its own items.

The template's context is typed: `let-item` is a `LegendItem`, with the series' `name`, `color`, `icon` and `hidden`, or the name's in a pie chart. A `color` from the [palette](/theming#series-colors) is a `var()`: use it in CSS, as here.

Screen readers read the template's text out, as the button's name in a toggleable legend, so:

- keep the series' name in it, the same whether the series is hidden or not, and show the state in the look: the button already tells it;
- mark what only decorates, such as a swatch, `aria-hidden="true"`;
- in a toggleable legend, put no buttons or links in it: it's inside a button.

Forced colors, as Windows' contrast themes set them, replace the colors you set, and print drops backgrounds by default: give what shows the series' color `forced-color-adjust: none` and `print-color-adjust: exact`, as the swatch here has.

{{ NgDocActions.demo("LegendTemplateDemo") }}

## A legend out of the chart

To put the legend somewhere else on the page, in a header say, give the chart a reference and name it with `for`:

```html
<mira-legend [for]="chart" />
<mira-line-chart #chart [data]="day">…</mira-line-chart>
```

There the legend is a block of the page, where you write it, and the chart leaves it no room. Its `position` only picks its layout: rows for `'top'` and `'bottom'`, a column for `'left'` and `'right'`. Its colors come from above it, as in a chart, the [palette's](/theming#series-colors) too: set them on an element around both, or the legend shows the palette's own colors where the chart shows yours.

Out of the chart, nothing tells screen readers which chart the list belongs to: wrap it in a group with a name, `<div role="group" aria-label="…">`, as here.

{{ NgDocActions.demo("LegendOutsideDemo") }}

A chart in an `@if` or a `@defer` block can be named from outside the block only through a query by its class, `viewChild(MiraLineChart)`. While there's no chart, the legend lists nothing.
