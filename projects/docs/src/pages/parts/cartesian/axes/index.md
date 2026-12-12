> They go in a cartesian chart, one that plots its data along x and y: the line chart, the area chart and the bar chart.

`<mira-x-axis>` runs under the plot. By default it lays out categories: a tick per datum, labelled with the datum's value under `dataKey`; without a `dataKey`, the ticks show indexes. With `type="number"`, it lays out [numbers](/parts/cartesian/axes#numbers-along-x) instead. Its line runs at zero, and its ticks and labels stay at the bottom, clear of values below zero.

`<mira-y-axis>` runs left of the plot, or right of it with `position="right"`, for [a second y axis](/parts/cartesian/axes#a-second-y-axis). It fits the values of the series measured on its side that aren't [hidden](/parts/general/legend#hiding-a-series), and zero, rounded out to round ticks, and prints them as numbers in the app's locale (`LOCALE_ID`), or as its [`tickFormat`](/parts/cartesian/axes#formats) writes them. Without values to show, as while its series are all hidden, it shows only its line, and with values that are all zero, zero alone.

In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), the axes trade roles: the y axis labels the data, by its `dataKey`, with its line at zero on the left, or along the plot's right edge on the right, and the x axis marks the values, with its line at the bottom.

An axis takes room from the plot: `height` under it for the x axis, 30px by default, and `width` beside it for a y axis, 60px by default, or in a horizontal bar chart, as much as its [labels](/charts/bar-chart/horizontal-bars#long-labels) take, up to a third of the chart's width. All take their color from `--mira-axis-color`. A chart takes one x axis, and one y axis on each side: a second one of a kind throws.

## Ticks

`tickCount` asks the y axis for about so many ticks, 5 by default. It's a hint: the axis keeps its ticks 1, 2 or 5 times a power of ten apart, so it may show a few more or a few fewer. Both charts plot what a home's solar panels made on a sunny day, from 0 to 4.1 kW: 5 gives 6 ticks, 1 apart, and 10 gives 10 ticks, 0.5 apart.

{{ NgDocActions.demo("AxesTicksDemo") }}

## Numbers along x

With `type="number"`, the x axis places each datum at its value under `dataKey`, along a straight scale: from the lowest value at the plot's left edge to the highest at its right edge, exactly, with neither zero nor the ends rounded out. Readings taken at uneven times then sit at their times, where categories give each one the same step. Here a home's meter is read once a week, at a steady 13 kWh a day, but not for seven weeks, nor for twelve: as categories, each skipped stretch looks like a jump in usage.

{{ NgDocActions.demo("AxesNumberDemo") }}

- The ticks go at about `tickCount` round values within the data's span, 5 by default, or at the values you give in `ticks`; those outside the span are left out. As on the y axis, `tickCount` is a hint: the ticks stay 1, 2 or 5 times a power of ten apart.
- A datum without a number or a date there has no place, and the line breaks at it, unless it runs on over the gaps with [`connectGaps`](/charts/line-chart/missing-values#running-on-over-the-gaps). Without a `dataKey`, the data's indexes are the values.
- A line runs through the data in the order you give them, so sort them by their value along x.
- A stretch with no rows is no gap: the line runs straight on over it, as a meter's total should. To break the line there, put in a row without a value, such as `{ day: 40 }`.
- The pointer finds the datum nearest it along x, the first one on a tie, and passes over a datum where no visible series has a value. So put values measured at the same moment in one row: of two rows at one time, only the first can be found.
- Lines and areas take numbers along x. A bar chart lays its data out by category, a band per datum, and throws on `type="number"`.

## Dates

The library has no calendar of its own: dates go along x as numbers, each a time in ms, or a `Date`, which counts as its time. Give the ticks you want in `ticks`, the first of each month here, and write them with `tickFormat`, such as `Intl.DateTimeFormat`'s `format`, which takes a time in ms: round ticks on times in ms would fall at odd hours. The tooltip's title is the datum's label, which `labelFormat` writes, the day here, finer than the ticks; without it, `tickFormat` writes the labels too.

{{ NgDocActions.demo("AxesDatesDemo") }}

Make the ticks and their format in one time zone, as both are in UTC here. A format in the reader's own zone would label the first of January as the 31st of December west of UTC, and a page rendered on the server, in the server's zone, could read otherwise than the browser draws it.

## Formats

`tickFormat` writes an axis' labels: `(value) => string`. The y axis writes its ticks with it, and the x axis, on a number axis, its ticks and the data's labels, which title the tooltip, unless `labelFormat` writes those. Unset, they're numbers in the app's locale, `1,000` in English. For `1000`, or a unit:

```ts
protected readonly kwh = (value: number) => `${value} kWh`
```

```html
<mira-y-axis [tickFormat]="kwh" />
```

Categories show as they are: the x axis doesn't apply its `tickFormat` to them.

## A second y axis

A measure of another size goes on a y axis of its own, on the right: write a `<mira-y-axis position="right">`, and give its series `yAxis="right"`. Here what a home used each month, in kWh, stands in bars measured on the left, and the price of a kWh, in €, runs as a line measured on the right. On the left axis, the price, under 1, would lie flat on zero.

```ts
protected readonly euros = new Intl.NumberFormat('en', {
  style: 'currency',
  currency: 'EUR',
}).format
```

```html
<mira-y-axis />
<mira-y-axis position="right" [tickFormat]="euros" />
<mira-bar dataKey="usage" fill="#3b82f6" />
<mira-line dataKey="price" stroke="#65a30d" yAxis="right" />
```

{{ NgDocActions.demo("AxesRightDemo") }}

- Each side fits the visible series measured on it, and zero. A series is measured on the left unless it says `yAxis="right"`, and it [stacks](/charts/bar-chart/stacked-bars#on-each-side) only with the series on its own side, whatever their `stackId`.
- Give each axis its unit, as `tickFormat` does here with €: the two series share the plot, but not a scale, so where they cross says nothing.
- The right axis takes its `width` from the plot, as the left one does, and has a `tickCount` of its own. A side without an axis of its own takes the other axis' `tickCount`.
- Without values to show on a side, as while its series are all hidden, its axis shows only its line: click € per kWh in the legend. The [grid](/parts/cartesian/grid) draws its lines across at the left axis' ticks, or at the right one's while the left side has no values other than zero.
- A right axis with no series of its own repeats the left one, for a wide chart that wants its values on both sides.

### Zero at one height

Zero is at the same height on both axes. Where each axis' own ticks put it there already, as above, where the values on both sides are all above zero, each keeps them. Where they don't, both axes take as many steps below zero, and as many above it, each a round step of its own, so each tick on the right falls on a grid line of the left. In all, they take about as many steps as their two `tickCount`s ask for on average.

Here the left side measures the balance of what the home used less what its panels made, below zero in summer. For the zeros to meet, the price's axis reaches below zero, where it has no values, and the balance's runs on past its highest value:

{{ NgDocActions.demo("AxesZeroDemo") }}

## Without axes

Every part of a chart is optional. Leave the axes out, and the plot takes their room: a small chart with no axes, no grid and no dots makes a sparkline.

{{ NgDocActions.demo("AxesNoneDemo") }}
