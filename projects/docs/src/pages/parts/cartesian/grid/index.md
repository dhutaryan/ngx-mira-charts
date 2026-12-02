> It goes in a cartesian chart, one that plots its data along x and y: the line chart, the area chart and the bar chart.

`<mira-cartesian-grid>` draws lines across the plot at the round values of the y scale, and down it at each datum. Write it before the series, so they're drawn over it. It takes its color from `--mira-grid-color`.

`[horizontal]="false"` leaves out the lines across, `[vertical]="false"` the lines down, and `strokeDasharray` dashes them, as the svg attribute does. The charts plot what a home's solar panels made on a sunny day, in kW.

{{ NgDocActions.demo("GridDemo") }}
