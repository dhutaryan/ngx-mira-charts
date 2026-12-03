A line plots finite numbers only. Where a datum has anything else under its key, such as `null`, a missing key, `NaN` or a string like `'0.9'`, the line breaks, and picks up again at the next value. So turn values that come as strings, from a CSV file or an API, into numbers first.

Here a home's meter was offline at 10:00 and 12:00: the blue line, what the home uses, breaks there, while the amber one, what its solar panels make, goes on.

{{ NgDocActions.demo("LineGapsDemo") }}

## In a stack

A line in a stack, one with a [`stackId`](/charts/line-chart/overview#stacked-lines), breaks where it has no value too, and the lines after it rest there as if it were zero.
