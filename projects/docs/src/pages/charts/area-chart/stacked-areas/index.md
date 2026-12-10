Give areas the same `stackId`, and each is filled down to the one before it rather than to zero, in the order they're written, the first at the bottom. It's one attribute on each area, and the y axis fits the stacks:

```html
<mira-area dataKey="fromSolar" stackId="energy" stroke="#d97706" />
<mira-area dataKey="fromGrid" stackId="energy" stroke="#3b82f6" />
```

Here what a home uses through a sunny day, in kW, is split in two: the amber area is what its solar panels cover, and the blue area what comes from the grid, so the top line is the home's usage. The tooltip shows each area's own value, not the sum. Each area's bigger dot under the pointer stays over the fills of the areas above it; where two of them meet, as around noon here, where the grid gives nothing, the later area's dot is on top.

A stack takes in only the areas measured on its side: areas measured on [a second y axis](/parts/cartesian/axes#a-second-y-axis), with `yAxis="right"`, stack apart from those on the left, even with the same `stackId`.

Give the areas of a stack one `curve`. An area draws both its edges on its own curve, its line and the edge it shares with the area before it, so where two areas take different curves, the edges between them part. A smooth curve, `curve="monotone"`, bends each line by its own neighbours: where an area is zero beside values that turn, its line can dip a little under the area before it. A stack with zeros in it, like this one, reads best with straight lines.

{{ NgDocActions.demo("AreaStackedDemo") }}

## Below zero

Values below zero stack down from zero, apart from the values above it. Here the pink area is the panels' surplus, sold to the grid around midday and written as values below zero, in the same stack. A zero rests on its area's side: the pink area, at zero all night, stays at zero, while the blue one, at zero around noon, rests on the amber one.

Keep each area of a stack on one side of zero: an area whose values cross zero moves to the other side's stack there, and leaves a hole between its two values.

{{ NgDocActions.demo("AreaStackedBelowZeroDemo") }}

## Gaps and gradients

Where an area in a stack has no value, it thins to nothing there rather than breaking, so the areas after it stay on it and the stack has no hole: [Missing values](/charts/area-chart/missing-values) shows it. With `gradient`, each area of a stack fades toward zero from where its line is farthest from zero at a value of its own, as an area alone does.
