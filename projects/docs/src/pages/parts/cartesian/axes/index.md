> They go in a cartesian chart, one that plots its data along x and y: the line chart, the area chart and the bar chart.

`<mira-x-axis>` runs under the plot. By default it lays out categories: a tick per datum, labelled with the datum's value under `dataKey`, as it is, or as its [`tickFormat`](/parts/cartesian/axes#formats) writes it; without a `dataKey`, the ticks show indexes. Where the labels would run into each other, it [leaves some out](/parts/cartesian/axes#labels-that-fit). With `type="number"`, it lays out [numbers](/parts/cartesian/axes#numbers-along-x) instead. Its line runs at zero, and its ticks and labels stay at the bottom, clear of values below zero.

`<mira-y-axis>` runs left of the plot, or right of it with `position="right"`, for [a second y axis](/parts/cartesian/axes#a-second-y-axis). It fits the values of the series measured on its side that aren't [hidden](/parts/general/legend#hiding-a-series), and zero, rounded out to round ticks, or takes [a range of your own](/parts/cartesian/axes#a-range-of-your-own), and prints its ticks as numbers in the app's locale (`LOCALE_ID`), or as its [`tickFormat`](/parts/cartesian/axes#formats) writes them. Without values to show, as while its series are all hidden, it shows only its line, and with values that are all zero, zero alone, unless its range says how far it runs.

In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), the axes trade roles: the y axis labels the data, by its `dataKey`, with its line at zero on the left, or along the plot's right edge on the right, and the x axis marks the values, with its line at the bottom.

An axis takes room from the plot: `height` under it for the x axis, 30px by default, and `width` beside it for a y axis, 60px by default, or in a horizontal bar chart, as much as its [labels](/charts/bar-chart/horizontal-bars#long-labels) take, up to a third of the chart's width. All take their color from `--mira-axis-color`. A chart takes one x axis, and one y axis on each side: a second one of a kind throws.

## Ticks

`tickCount` asks the y axis for about so many ticks, 5 by default. It's a hint: the axis keeps its ticks 1, 2 or 5 times a power of ten apart, so it may show a few more or a few fewer. Both charts plot what a home's solar panels made on a sunny day, from 0 to 4.1 kW: 5 gives 6 ticks, 1 apart, and 10 gives 10 ticks, 0.5 apart.

{{ NgDocActions.demo("AxesTicksDemo") }}

## Numbers along x

With `type="number"`, the x axis places each datum at its value under `dataKey`, along a straight scale: from the lowest value at the plot's left edge to the highest at its right edge, exactly, with neither zero nor the ends rounded out. Readings taken at uneven times then sit at their times, where categories give each one the same step. Here a home's meter is read once a week, at a steady 13 kWh a day, but not for seven weeks, nor for twelve: as categories, each skipped stretch looks like a jump in usage.

{{ NgDocActions.demo("AxesNumberDemo") }}

- The ticks go at about `tickCount` round values, 5 by default, or at the values you give in `ticks`. Those past the axis' ends, the data's or [your own](/parts/cartesian/axes#along-x), are left out, and where their labels would run into each other, [some more](/parts/cartesian/axes#labels-that-fit). As on the y axis, `tickCount` is a hint: the ticks stay 1, 2 or 5 times a power of ten apart.
- A datum without a number or a date there has no place, and the line breaks at it, unless it runs on over the gaps with [`connectGaps`](/charts/line-chart/missing-values#running-on-over-the-gaps). Without a `dataKey`, the data's indexes are the values.
- A line runs through the data in the order you give them, so sort them by their value along x.
- A stretch with no rows is no gap: the line runs straight on over it, as a meter's total should. To break the line there, put in a row without a value, such as `{ day: 40 }`.
- The pointer finds the datum nearest it along x, the first one on a tie, and passes over a datum where no visible series has a value. So put values measured at the same moment in one row: of two rows at one time, only the first can be found.
- Lines and areas take numbers along x. A bar chart lays its data out by category, a band per datum, and throws on `type="number"`.

## Dates

The library has no calendar of its own: dates go along x as numbers, each a time in ms, or a `Date`, which counts as its time. Give the ticks you want in `ticks`, the first of each month here, and write them with `tickFormat`, such as `Intl.DateTimeFormat`'s `format`, which takes a time in ms: round ticks on times in ms would fall at odd hours. The tooltip's title is the datum's label, which `labelFormat` writes, the day here, finer than the ticks; without it, `tickFormat` writes the labels too.

{{ NgDocActions.demo("AxesDatesDemo") }}

Make the ticks and their format in one time zone, as both are in UTC here. A format in the reader's own zone would label the first of January as the 31st of December west of UTC, and a page rendered on the server, in the server's zone, could read otherwise than the browser draws it.

Bars stand on categories, not on a number axis. A date under a bar is a category, which a [format](/parts/cartesian/axes#formats) writes as well.

## Formats

A format is a function of yours, `(value) => string`: the library calls it with a value, and writes the text it gives back. An axis' `tickFormat` writes what's at its ticks, and the tooltip follows: its values take the format of the y axis they're measured on, and its title the x axis' `labelFormat`, or without one, its `tickFormat`. Here the months are dates: the x axis writes them as "Jan" under the bars, and as "January 2025" in the tooltip, and the y axis gives the values their unit in both places:

{{ NgDocActions.demo("AxesFormatsDemo") }}

```ts
protected readonly kwh = (value: number) => `${value.toLocaleString('en')} kWh`

protected readonly month = new Intl.DateTimeFormat('en', {
  month: 'short',
  timeZone: 'UTC',
}).format

protected readonly monthAndYear = new Intl.DateTimeFormat('en', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
}).format
```

```html
<mira-x-axis
  dataKey="date"
  [tickFormat]="month"
  [labelFormat]="monthAndYear"
/>
<mira-y-axis [tickFormat]="kwh" />
```

- Unset, numbers are written in the app's locale, `1,000` in English, and categories as they are. A `Date` is then written as JavaScript does it, with its time and its zone, so give it a format.
- On categories, the x axis' formats take what's under its `dataKey` as it is in the data, a text, a number or a `Date`, or without a `dataKey`, the datum's index. A datum with nothing there, or an invalid `Date`, has an empty label. `Intl.DateTimeFormat` takes no date written as a text: make `'2025-01-01'` a `Date` first. On a [number axis](/parts/cartesian/axes#numbers-along-x), they take a number, a date's time in ms too.
- Ticks are round, but a value in the tooltip comes as it is in the data, such as 1234.5678. Round it in the format, as `toLocaleString` does here, to three decimals at most.
- Without a `labelFormat`, a `tickFormat` that shortens "January" to "Jan" shortens it in the tooltip's title too.
- Where an axis' format suits its ticks alone, as one that writes 4K for 3,980 or that knows a name for each tick only, or where the chart has no y axis, a series writes its values itself, with its [`valueFormat`](/parts/general/tooltip#values).
- In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), the y axis' `tickFormat` writes the data's labels and the tooltip's title, and the x axis' writes the values.

## Labels that fit

An axis leaves room between its labels. Where they'd run into each other, it shows fewer, as many as have room beside one another, and their ticks and the grid's lines go with them. There's nothing to set: drag the box's corner, and the charts label more of their data as they widen, and fewer as they narrow.

{{ NgDocActions.demo("AxesFitDemo") }}

- On categories, the x axis keeps every second, third… label from the first, so the days read 1, 3, 5… on a wide chart, and 1, 4, 7… on a narrow one. Every datum keeps its place: the pointer finds it, and the tooltip shows its label.
- On a [number axis](/parts/cartesian/axes#numbers-along-x), it asks for fewer round values, one at a time, so the step stays round: 0, 1,000, 2,000 rather than 0, 1,500, 3,000, and 2 at the fewest. Of the `ticks` you give, it keeps every second, third… from the lowest.
- In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), the y axis keeps every second, third… label from the top, by the height of a line of text, and the x axis asks for fewer round values, so the end of the axis follows the step: up to 4,000 by 1,000, where 3,500 by 500 would run into each other.
- A label a [format](/parts/cartesian/axes#formats) writes empty shows nothing, and takes no room. Where the labels that show would run into each other, the axis keeps every second, third… of them, and the data with an empty label lose their ticks: label only the odd hours, and on a narrow chart, the axis shows 01:00, 05:00, 09:00…
- The labels are measured as the page draws them, in their font, in its case and with its room between letters and words, as a format writes them. On the server, where nothing can measure them, the axis guesses their width from their characters, so the browser may show a few more or a few fewer once it draws the chart.
- A y axis leaves none of its values out: in a chart too low for 5 of them, ask it for fewer with `tickCount`.

## A range of your own

A y axis fits its values, and zero. With `min` and `max`, it runs between ends of your own instead, whatever its values. Here a home's battery charges from the solar panels on a cloudy day, up to 47%. On an axis that fits the values, it looks almost full in the afternoon; from 0 to 100, it shows that it's less than half full:

{{ NgDocActions.demo("AxesRangeDemo") }}

- An end you give is exact, and the ticks stay on round values between the two: from 0 to 60, `[tickCount]="12"` puts them 5 apart. An end you don't give fits the values, rounded out to a tick, as without a range.
- What's past an end isn't drawn: a line or an area is cut at the edge of the plot, a bar ends there, and a value past it has no dot. The tooltip still shows the value.
- Given both ends, the axis has its ticks without data too, so a chart that waits for its data already has its scale.
- In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), the x axis marks the values, so `min` and `max` go on it.

### Without zero

Where the values are far from zero, as a room's temperature is, an axis with zero presses the line flat. `[includeZero]="false"` fits the axis to the values alone:

{{ NgDocActions.demo("AxesWithoutZeroDemo") }}

The x axis' line runs at zero, and bars and areas start there. Where zero isn't on the axis, with `includeZero` off or past an end you give, they go to the edge of the plot nearest to it, and the bars' lengths no longer compare: a bar twice as long isn't twice the value. So keep zero under bars, or draw the values as a line.

### Along x

On a [number axis](/parts/cartesian/axes#numbers-along-x), `min` and `max` put the x axis' ends where you say, as numbers or dates, in place of the data's lowest and highest value. Inside the data, they show a part of them: the rest isn't drawn, the pointer doesn't find it, and the y axis fits the values that are left. Past the data, they leave room, as for the rest of a day.

Here a home's usage, in kW, is read every two hours from Monday to Wednesday afternoon, and on Monday evening, it charges its car. The second chart is given Wednesday, from midnight to midnight: the days before it aren't drawn, so the y axis fits Wednesday's values alone, and the evening to come keeps its room. `min` and `max` set only the ends. The ticks come from `ticks`: one a day on the first chart, one every six hours on the second.

{{ NgDocActions.demo("AxesWindowDemo") }}

## A second y axis

A measure of another size goes on a y axis of its own, on the right: write a `<mira-y-axis position="right">`, and give its series `yAxis="right"`. Here what a home used each month, in kWh, stands in bars measured on the left, and the price of a kWh, in €, runs as a line measured on the right. On the left axis, the price, under 1, would lie flat on zero.

```ts
protected readonly kwh = (value: number) => `${value.toLocaleString('en')} kWh`

protected readonly euros = new Intl.NumberFormat('en', {
  style: 'currency',
  currency: 'EUR',
}).format
```

```html
<mira-y-axis [tickFormat]="kwh" />
<mira-y-axis position="right" [tickFormat]="euros" />
<mira-bar dataKey="usage" fill="#3b82f6" />
<mira-line dataKey="price" stroke="#65a30d" yAxis="right" />
```

{{ NgDocActions.demo("AxesRightDemo") }}

- Each side fits the visible series measured on it, and zero, or takes [a range of its own](/parts/cartesian/axes#a-range-of-your-own). A series is measured on the left unless it says `yAxis="right"`, and it [stacks](/charts/bar-chart/stacked-bars#on-each-side) only with the series on its own side, whatever their `stackId`.
- Give each axis its unit, as [`tickFormat`](/parts/cartesian/axes#formats) does here with kWh and €, and each value in the tooltip has the unit of its axis. The two series share the plot, but not a scale, so where they cross says nothing.
- The right axis takes its `width` from the plot, as the left one does, and has a `tickCount` of its own. A side without an axis of its own takes the other axis' `tickCount`.
- Without values to show on a side, as while its series are all hidden, its axis shows only its line: click Price per kWh in the legend. The [grid](/parts/cartesian/grid) draws its lines across at the left axis' ticks, or at the right one's while the left one has no tick but at zero.
- A right axis with no series of its own repeats the left one, for a wide chart that wants its values on both sides. Given both `min` and `max`, it runs between them instead, for the same values in another unit: in °F, from `min="50"` to `max="86"`, beside the left one's °C, from 10 to 30.

### Zero at one height

Zero is at the same height on both axes. Where each axis' own ticks put it there already, as above, where the values on both sides are all above zero, each keeps them. Where they don't, both axes take as many steps below zero, and as many above it, each a round step of its own, so each tick on the right falls on a grid line of the left. In all, they take about as many steps as their two `tickCount`s ask for on average.

Here the left side measures the balance of what the home used less what its panels made, below zero in summer. For the zeros to meet, the price's axis reaches below zero, where it has no values, and the balance's runs on past its highest value:

{{ NgDocActions.demo("AxesZeroDemo") }}

With [a range of its own](/parts/cartesian/axes#a-range-of-your-own), or with `includeZero` off, an axis keeps its zero where that puts it. The other axis then puts its own at that height, and their ticks line up there alone. That needs a zero on the first axis, and room for the other one's values: beside values below zero, a range from 0 to 100 has none, and the other axis keeps zero at a height of its own. Give the range room there, as with `min="-100"`, and the zeros meet. With no zero on the left axis, the x axis' line runs at the right one's, where the bars measured there start.

## Without axes

Every part of a chart is optional. Leave the axes out, and the plot takes their room: a small chart with no axes, no grid and no dots makes a sparkline. A range is set on its axis, so without a y axis, the plot fits the values and zero.

{{ NgDocActions.demo("AxesNoneDemo") }}
