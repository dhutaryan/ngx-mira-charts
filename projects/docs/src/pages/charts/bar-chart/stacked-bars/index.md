Give bars the same `stackId`, and they stand on each other in one place of the band, in the order they're written, the first at the bottom. It's one attribute on each bar, with nothing to set on the chart, and the y axis fits the stacks:

```html
<mira-bar dataKey="fromSolar" stackId="energy" fill="#d97706" />
<mira-bar dataKey="fromGrid" stackId="energy" fill="#3b82f6" />
```

Here what a home used each month, in kWh, is split in two: the amber part came from its solar panels, and the blue part from the grid, so each bar is the month's usage. The tooltip shows each part's own value, not the sum. Bars without a `fill` each take a different color from the [palette](/theming#series-colors), so the parts of a stack stay apart.

{{ NgDocActions.demo("BarStackedDemo") }}

## Below zero

Values below zero stack down from zero, apart from the values above it, so the two never overlap. Here the pink bars are what the panels made beyond what the home used, sold to the grid and written as values below zero, in the same stack:

```html
<mira-bar dataKey="sold" stackId="energy" fill="#db2777" />
```

{{ NgDocActions.demo("BarStackedBelowZeroDemo") }}

## Beside other bars

A stack takes one place in the band, and bars without a `stackId`, or with another one, stand beside it, as grouped bars do, in the order their first bars are written. Here last year's usage, a bar of its own in gray, stands beside this year's stack. A click on an item of the legend hides its series: the rest of its stack closes up, and while any bar of it is shown, the stack keeps its place in the band.

{{ NgDocActions.demo("BarStackBesideDemo") }}

Where a bar of a stack has no value, it has no bar, and the bars after it rest on the one before it, as [Missing values](/charts/bar-chart/missing-values) says.

## On each side

A stack takes in only the bars measured on its side. Bars measured on [a second y axis](/parts/cartesian/axes#a-second-y-axis), with `yAxis="right"`, stack apart from those on the left, even with the same `stackId`, and take a place of their own in the band, beside the left side's stack.
