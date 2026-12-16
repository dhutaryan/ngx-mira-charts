`<mira-bar-chart>` plots its data over categories along x, a band per datum. Each `<mira-bar>` in it is a series: a bar in each band, from zero to the value under its `dataKey`. The cursor marks the whole band under the pointer. With more than one `<mira-bar>`, the bars of each band stand side by side: see [Grouped bars](/charts/bar-chart/grouped-bars). With `horizontal`, the bands go down the y axis and the bars lie across: see [Horizontal bars](/charts/bar-chart/horizontal-bars).

The demos on these pages follow a year at a home with solar panels, in kWh. Here the amber bars are what the panels made each month.

{{ NgDocActions.demo("BarChartDemo") }}

The x axis labels the bars with what's under its `dataKey`. For a `Date`, give it a [format](/parts/cartesian/axes#formats): "Jan" under the bars, "January 2025" in the tooltip.

Keep zero on the y axis under bars: where it's [left out](/parts/cartesian/axes#without-zero), they start at the edge of the plot, and their lengths don't compare.

## Values below zero

A bar for a value below zero goes down from the x axis, which runs at zero, with its labels at the bottom. Here the bars are the home's balance with the grid, month by month: above zero it drew more from the grid than it sent, below zero its panels sent more than it drew.

{{ NgDocActions.demo("BarBelowZeroDemo") }}
