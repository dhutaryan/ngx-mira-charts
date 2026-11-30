A line goes straight from one value to the next (`curve="linear"`, the default). With `curve="monotone"` it bends smoothly through the values but never past them: between two values it stays within them, so it makes up no peaks.

Both charts plot the same day at a home with solar panels. On the smooth one, too, the amber line, what the panels make, doesn't dip below zero at night.

{{ NgDocActions.demo("LineCurveDemo") }}
