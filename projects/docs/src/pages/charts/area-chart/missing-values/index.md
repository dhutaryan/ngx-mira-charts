An area plots finite numbers only. Where a datum has anything else under its key, such as `null`, a missing key, `NaN` or a string like `'0.9'`, the area breaks, and picks up again at the next value: each stretch is filled on its own. So turn values that come as strings, from a CSV file or an API, into numbers first. A value alone between two gaps fills nothing: it shows as its dot with `dot` on, and otherwise only under the pointer.

Here a home's meter was offline at 10:00 and 14:00: the blue area, what the home uses, breaks there, and with `dot` on, its value at 12:00 shows as a dot, while the amber one, what its solar panels make, goes on.

{{ NgDocActions.demo("AreaGapsDemo") }}

With `connectGaps`, the area and its line run on from a value over the data without one to the next value instead, as a [line](/charts/line-chart/missing-values#running-on-over-the-gaps) does with it.

## In a stack

An area in a stack, one with a [`stackId`](/charts/area-chart/stacked-areas), doesn't break where it has no value: it thins to nothing there, its line running along the area before it, with no dot. The areas after it rest there as if it were zero, so the stack has no hole for them to sag into. An area in a stack with no value at all draws nothing, and `connectGaps` changes nothing in a stack.

Here the grid's meter was offline at 18:00: the blue area, what came from the grid, thins down to the amber one there, with no dot, and the tooltip has no row for it.

{{ NgDocActions.demo("AreaStackedGapsDemo") }}
