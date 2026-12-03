A bar plots finite numbers only. Where a datum has anything else under its key, such as `null`, a missing key, `NaN` or a string like `'320'`, it has no bar, and its place in the band stays empty: the other bars of the band don't move. So turn values that come as strings, from a CSV file or an API, into numbers first.

Here a home's meter was offline in March: the blue bar, what the home used, is missing, while the amber one, what its solar panels made, keeps its place.

{{ NgDocActions.demo("BarGapsDemo") }}

## In a stack

A bar in a stack, one with a [`stackId`](/charts/bar-chart/stacked-bars), has no bar where it has no value either, and the bars after it rest on the bar before it, as if it were zero.
