With `horizontal`, `<mira-bar-chart>` lays its data out down the y axis, a band per datum, the first at the top, and their values along x: the bars lie across, from zero to the right, or to the left for a value below zero. The y axis labels the data by its `dataKey`, and the x axis marks the values. It's one attribute on the chart, and the `dataKey` on the y axis:

```html
<mira-bar-chart horizontal [data]="appliances">
  <mira-x-axis />
  <mira-y-axis dataKey="appliance" />
  <mira-bar dataKey="usage" fill="#3b82f6" />
</mira-bar-chart>
```

Bars lie across where their labels are long, or where there are many of them. Here the blue bars are what each appliance of a home used in a year, in kWh, largest first. The cursor marks the band under the pointer across the plot, and the tooltip goes below the band, or above it where it doesn't fit, beside the pointer.

{{ NgDocActions.demo("BarHorizontalDemo") }}

## Long labels

The y axis takes as much room as its widest label, measured in its font, up to a third of the chart's width. A label longer than that is cut short with an ellipsis, and shows whole as the pointer rests on it, and in the tooltip's title. Given a `width`, the axis takes that room whatever its labels, and cuts short those that don't fit. To write the labels otherwise, such as a `Date` as "Jan", give the axis a [`tickFormat`](/parts/cartesian/axes#formats): the room follows what it writes.

On the server, where nothing can measure the labels, the axis guesses their width from their characters, and measures them once the browser draws the chart.

With many bars in a low chart, the labels would stand closer than a line of text is tall: the y axis then keeps every second, third… label from the top, as many as have room one above another, as the [x axis does](/parts/cartesian/axes#labels-that-fit). A taller chart labels more of them.

{{ NgDocActions.demo("BarHorizontalLongDemo") }}

## Several series

The bars of several series share each band, one under the other, the first series written at the top, as a legend lists them. A [stack](/charts/bar-chart/stacked-bars) runs from zero to the right, each bar on the end of the one before it, in the order they're written. Here amber is what a home's solar panels made each month, and blue what it used:

{{ NgDocActions.demo("BarHorizontalGroupedDemo") }}

## Below zero

A bar for a value below zero goes left from zero. The y axis' line runs at zero, where the bars grow from, and its labels stay beside the plot, clear of the bars. Here the pink bars are the home's balance with the grid: right of zero it drew more from the grid than its panels sent, left of zero they sent more.

{{ NgDocActions.demo("BarHorizontalBelowZeroDemo") }}

## The order

The first datum goes at the top, as a list reads. To rank the bars, sort the data, as the appliances above are, largest first. To show them the other way round, reverse them in your component, `[...appliances].reverse()`, and give the chart that.

## Turning the chart

`horizontal` can change as the app runs, as for a narrow screen, and the bars turn at once. Give both axes the `dataKey`: the axis that holds the data labels them, and the other one's counts for nothing, so one binding turns the chart. Here `narrow` is a signal of your app:

```html
<mira-bar-chart [horizontal]="narrow()" [data]="appliances">
  <mira-x-axis dataKey="appliance" />
  <mira-y-axis dataKey="appliance" />
  <mira-bar dataKey="usage" fill="#3b82f6" />
</mira-bar-chart>
```

{{ NgDocActions.demo("BarHorizontalTurnDemo") }}

An axis' [`tickFormat`](/parts/cartesian/axes#formats) writes whatever the axis marks: the data one way round, the values the other. In a chart that turns, give both axes a function that tells the two apart, such as one that adds a unit to numbers alone:

```ts
protected readonly withUnit = (value: string | number) =>
  typeof value === 'number' ? `${value.toLocaleString('en')} kWh` : value
```

```html
<mira-x-axis dataKey="appliance" [tickFormat]="withUnit" />
<mira-y-axis dataKey="appliance" [tickFormat]="withUnit" />
```

## Bars only

A horizontal chart takes bars only: a `<mira-line>` or a `<mira-area>` in it throws, hidden or shown, as does a series measured on [a second y axis](/parts/cartesian/axes#a-second-y-axis), with `yAxis="right"`. There, the x axis marks round values from zero, or between the [`min` and `max`](/parts/cartesian/axes#a-range-of-your-own) it's given, by its `tickCount` and its `tickFormat`; its `type`, `ticks` and `labelFormat` count for nothing.

A layer of your own tells a horizontal chart by its y scale: see [Layers of your own](/parts/cartesian/layers#in-a-horizontal-chart).
