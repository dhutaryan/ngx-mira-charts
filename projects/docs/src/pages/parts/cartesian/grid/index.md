> It goes in a cartesian chart, one that plots its data along x and y: the line chart, the area chart and the bar chart.

`<mira-cartesian-grid>` draws lines across the plot at the round values of the y scale, the left one's with [a second y axis](/parts/cartesian/axes#a-second-y-axis), or the right one's while the left side has no values other than zero, and down it at the ticks of the x axis: at each datum, or on a [number axis](/parts/cartesian/axes#numbers-along-x) at its round values, or the ticks you give. In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), the scales trade places: it draws lines across at each datum, and down at the round values along x. Write it before the series, so they're drawn over it. It takes its color from `--mira-grid-color`.

`[horizontal]="false"` leaves out the lines across, `[vertical]="false"` the lines down, and `strokeDasharray` dashes them, as the svg attribute does. The charts plot what a home's solar panels made on a sunny day, in kW.

{{ NgDocActions.demo("GridDemo") }}
