`<mira-line-chart>` plots its data over categories along x, a point per datum. Each `<mira-line>` in it is a series: a line through the values under its `dataKey`. What's inside the chart is drawn in the order it's written, so the first part ends up at the bottom: here the grid, then the cursor at the hour under the pointer, the axes, and the two lines.

The demos on these pages follow a sunny day at a home with solar panels, in kW: the amber line is what the panels make, the blue one what the home uses.

{{ NgDocActions.demo("LineChartDemo") }}

## Values below zero

The y axis always takes in zero, and the x axis runs along it, with its labels at the bottom. Here the line is what the home trades with the grid: above zero it draws power, below zero it sends the panels' surplus.

{{ NgDocActions.demo("LineBelowZeroDemo") }}
