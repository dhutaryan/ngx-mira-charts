> They go in a cartesian chart, one that plots its data along x and y: the line chart, the area chart and the bar chart.

`<mira-x-axis>` runs under the plot, with a tick per datum, labelled with the datum's value under `dataKey`; without a `dataKey`, the ticks show indexes. Its line runs at zero, and its ticks and labels stay at the bottom, clear of values below zero.

`<mira-y-axis>` runs left of the plot. It fits the values of every series in the chart that isn't [hidden](/parts/general/legend#hiding-a-series), and zero, rounded out to round ticks, and prints them as numbers in the app's locale (`LOCALE_ID`).

An axis takes room from the plot: `height` under it for the x axis, 30px by default, and `width` left of it for the y axis, 60px by default. Both take their color from `--mira-axis-color`.

## Ticks

`tickCount` asks the y axis for about so many ticks, 5 by default. It's a hint: the axis keeps its ticks 1, 2 or 5 times a power of ten apart, so it may show a few more or a few fewer. Both charts plot what a home's solar panels made on a sunny day, from 0 to 4.1 kW: 5 gives 6 ticks, 1 apart, and 10 gives 10 ticks, 0.5 apart.

{{ NgDocActions.demo("AxesTicksDemo") }}

## Without axes

Every part of a chart is optional. Leave the axes out, and the plot takes their room: a small chart with no axes, no grid and no dots makes a sparkline.

{{ NgDocActions.demo("AxesNoneDemo") }}
