`<mira-line-chart>` plots its data over categories along x, a point per datum, or each datum at its value on a [number axis](/parts/cartesian/axes#numbers-along-x). Each `<mira-line>` in it is a series: a line through the values under its `dataKey`. What's inside the chart is drawn in the order it's written, so the first part ends up at the bottom: here the grid, then the cursor at the hour under the pointer, the axes, and the two lines. Only the bigger dots on the values under the pointer go over all of it.

The demos on these pages follow a sunny day at a home with solar panels, in kW: the amber line is what the panels make, the blue one what the home uses.

{{ NgDocActions.demo("LineChartDemo") }}

## Values below zero

The y axis takes in zero, unless you [leave it out](/parts/cartesian/axes#without-zero), and the x axis runs along it, with its labels at the bottom. Here the line is what the home trades with the grid: above zero it draws power, below zero it sends the panels' surplus.

{{ NgDocActions.demo("LineBelowZeroDemo") }}

## Stacked lines

Lines take a `stackId` too, as [bars](/charts/bar-chart/stacked-bars) and [areas](/charts/area-chart/stacked-areas) do: lines with the same one are drawn on each other, each point at its value added to the values of the lines before it, on its side of zero. In this pair, the amber line is what a home took from its solar panels, and the blue one runs at that plus what it took from the grid: at what the home used.

```html
<mira-line dataKey="fromSolar" stackId="energy" stroke="#d97706" />
<mira-line dataKey="fromGrid" stackId="energy" stroke="#3b82f6" />
```

A line for a total takes no `stackId`: in the stack, it would be drawn at the total plus the parts under it. A stack takes in only the lines measured on its side: lines measured on [a second y axis](/parts/cartesian/axes#a-second-y-axis), with `yAxis="right"`, stack apart from those on the left, even with the same `stackId`.
