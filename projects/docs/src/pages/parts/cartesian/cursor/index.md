> It goes in a cartesian chart, one that plots its data along x and y: the line chart, the area chart and the bar chart.

`<mira-cursor>` marks the datum under the pointer across the plot: a line at its x in a line or an area chart, and its whole band in a bar chart, lying across the plot in a [horizontal](/charts/bar-chart/horizontal-bars) one. Write it after the grid and before the series, so it's drawn between them. It lets the pointer through to what's under it.

It takes its color from `--mira-cursor-color`, and a band takes it at 25% opacity.

Point at the charts to see it, or tap them on a [touch screen](/touch). Both plot the same sunny day at a home with solar panels, in kW: amber is what the panels make, blue what the home uses.

{{ NgDocActions.demo("CursorDemo") }}
