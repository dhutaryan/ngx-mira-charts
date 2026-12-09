A line plots finite numbers only. Where a datum has anything else under its key, such as `null`, a missing key, `NaN` or a string like `'0.9'`, the line breaks, and picks up again at the next value. So turn values that come as strings, from a CSV file or an API, into numbers first.

Here a home's meter was offline at 10:00 and 12:00: the blue line, what the home uses, breaks there, while the amber one, what its solar panels make, goes on.

{{ NgDocActions.demo("LineGapsDemo") }}

## Running on over the gaps

With `connectGaps`, the line runs on from a value over the data without one to the next value, rather than breaking. It's for series measured at moments of their own, written in one list of rows, each row with a value of one of them. Here a day's temperature, on a [number axis](/parts/cartesian/axes#numbers-along-x) by time: indoors, blue, from the thermostat every three hours, and outdoors, amber, from a weather service at moments of its own. Without `connectGaps`, each line would break at every row of the other, and fall apart, mostly into dots.

{{ NgDocActions.demo("LineConnectGapsDemo") }}

The tooltip shows the values at the datum under the pointer: here, the one series measured at that moment. Put values measured at the same moment in one row: of two rows at one time, the pointer finds only the first. `connectGaps` is off by default.

## In a stack

A line in a stack, one with a [`stackId`](/charts/line-chart/overview#stacked-lines), breaks where it has no value too, with `connectGaps` as well, and the lines after it rest there as if it were zero.
