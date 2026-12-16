`<mira-pie-chart>` draws its data as pies, round the middle of the chart. Each `<mira-pie>` in it is a pie: a slice for each datum, as big a share of the circle as the datum's value under the pie's `dataKey` is of their sum, clockwise from 12 o'clock in the order of the data. A thin line in the color behind the chart keeps the slices apart, and the slices of the datum under the pointer move out a little. What's inside the chart is drawn in the order it's written, so the first pie ends up at the bottom. Import `MiraPieChart` and `MiraPie`, with the other parts you use.

The demos on these pages follow what the energy of a home with solar panels went to over a year, in kWh: heating, hot water, the car, cooking and washing. The legend says which slice is which, and the tooltip gives the value under the pointer, with the unit the pie's [`valueFormat`](/parts/general/tooltip#in-a-pie-chart) adds.

{{ NgDocActions.demo("PieChartDemo") }}

## Names

A datum's name tells its slices apart: the legend lists the names, the tooltip is headed by the one under the pointer, and each name keeps a color of its own. `nameKey` is the key of the names in the data. Without it, or for a datum with no value under it, a datum's name is its index: "0", "1" and on. Data with the same name share a color, and an item in the legend.

## Colors

A name without a color of its own takes one from the palette, as a series does in the other charts: in the order the names come in the data, from eight colors, each with a step of its own for the dark. A name keeps its color while it's in the data, hidden too, and one that leaves the data leaves its color to the next name that comes.

`colorKey` is the key of a datum's own color, any CSS color: a name with a datum that has one takes that color for its slices, and none from the palette, so the names after it go on from the color before. Here the car is gray:

{{ NgDocActions.demo("PieOwnColorsDemo") }}

Past the eighth name, a slice takes `--mira-palette-color-9` and on where they're set, and the palette's colors from the first again where they aren't. Round a pie, that can put two slices of the same color side by side: the last one touches the first at 12 o'clock. With more than eight names, set the colors past the eighth, as [Series colors](/theming#series-colors) shows, or give the names colors of their own.

## Values that make no slice

A datum with no value under the pie's key, or one that isn't a number, or is zero or below, has no slice in that pie, and the others share the circle. Its name stays in the legend.

## Its size

The pies go in the middle of the room the chart's `margin` leaves, 10px on every side, and are as big as fits there, across the narrower side. The slices under the pointer move out into the margin, which cuts them off where it's under 6px. A pie's `outerRadius` and `innerRadius` make it smaller, a donut, or a ring around another: [Donuts and rings](/charts/pie-chart/donuts-and-rings).

## Hiding names

The chart's `hiddenNames` hides names: their slices go from every pie, and the others close up to fill the circle. A toggleable legend hides a name, or shows it again, on a click on its item; bound both ways, `[(hiddenNames)]` keeps them in your app's state too: [Legend](/parts/general/legend).
