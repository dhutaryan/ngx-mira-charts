`<mira-area-chart>` plots its data over categories along x, a point per datum, or each datum at its value on a [number axis](/parts/cartesian/axes#numbers-along-x), as a line chart does. Each `<mira-area>` in it is a series: a line through the values under its `dataKey`, and the area between the line and zero filled in the line's color. What's inside the chart is drawn in the order it's written, so the first part ends up at the bottom, and the bigger dots on the values under the pointer over all of it. Import `MiraAreaChart` and `MiraArea`, with the other parts you use.

The demos on these pages follow a sunny day at a home with solar panels, in kW: the amber area is what the panels make, the blue one what the home uses.

{{ NgDocActions.demo("AreaChartDemo") }}

## Areas and lines together

Lines go in an area chart, and areas in a line chart. Write a `<mira-line>` for a series that reads better as a line: here what the home uses, over what the panels make. Write the area before the line, or the area's fill tints it; the bigger dots under the pointer stay over every fill either way.

{{ NgDocActions.demo("AreaWithLineDemo") }}

## Values below zero

The y axis takes in zero, unless you [leave it out](/parts/cartesian/axes#without-zero), and an area is filled to it: down from values above zero, and up from values below. Here the area is what the home trades with the grid: above zero it draws power, below zero it sends the panels' surplus.

{{ NgDocActions.demo("AreaBelowZeroDemo") }}

## Curves and dots

An area's line takes the same curves as a line, and the area follows it: `curve="monotone"` bends it smoothly through the values, without overshooting them. Its dots work as a line's, but an area has none on its values by default, as its fill already shows their shape: `dot` marks each value with one. A line has them on by default, so its page shows them turned off. The bigger dot under the pointer is on by default, and `[activeDot]="false"` leaves it out. The line chart's pages show both: [Curves](/charts/line-chart/curves) and [Dots](/charts/line-chart/dots).
