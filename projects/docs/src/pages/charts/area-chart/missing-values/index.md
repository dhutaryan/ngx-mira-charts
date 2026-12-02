An area plots finite numbers only. Where a datum has anything else under its key, such as `null`, a missing key, `NaN` or a string like `'0.9'`, the area breaks, and picks up again at the next value: each stretch is filled on its own. So turn values that come as strings, from a CSV file or an API, into numbers first. A value alone between two gaps fills nothing: it shows as its dot with `dot` on, and otherwise only under the pointer.

Here a home's meter was offline at 10:00 and 14:00: the blue area, what the home uses, breaks there, and with `dot` on, its value at 12:00 shows as a dot, while the amber one, what its solar panels make, goes on.

{{ NgDocActions.demo("AreaGapsDemo") }}
