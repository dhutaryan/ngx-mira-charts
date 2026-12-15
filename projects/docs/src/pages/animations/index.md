A chart animates its series, and a pie chart its pies, with nothing to set. As a series comes into the chart, a line draws in along its path, its dots shown at once, and an area opens from left to right; as the values change, the series move to their new places. Each takes half a second, eased in and out. Here usage is a line and solar an area: draw the chart again, take another day, or hide a series in the legend and show it again.

{{ NgDocActions.demo("AnimationsDemo") }}

A series comes into the chart on the first render, as it's added, as it's shown again in the legend, and as its first values come after none, as from a request. It moves as the data changes, as a series beside it or under it is hidden or shown and the y axis fits the rest, and as a stack forms or parts. A stacked series stays on the one before it all the way.

## Bars

A bar grows out of zero, up for a value above it and down for one below, so the bars of a stack that come together grow as one. Bars grow as they come with the chart, with their series, and with a datum or a value of their own; as the values change, they move, and as a series of bars is hidden or shown, the bars beside it narrow or widen to make room.

{{ NgDocActions.demo("AnimationsBarsDemo") }}

## Pies

A pie sweeps in from 12 o'clock round as it comes into the chart, uncovering its slices where they go: on the first render, as it's added, as its first slices come after none, and as a name is shown after every name was hidden. As the values change, its slices move to their new angles. A name hidden in the legend closes up where its slices are, as the others open over them, and a name shown again opens out of nothing. Hiding the last name left winds the pie back to 12 o'clock. Here the button takes the year before, and back.

{{ NgDocActions.demo("AnimationsPieDemo") }}

## Turning them off

`[animated]="false"` on a chart turns them off for that chart: the series, or the pies, are drawn where they go at once, in the middle of a move too.

How long they take is `--mira-animation-duration`, a plain time such as `300ms` or `0.3s`, 500ms unless it's set. Set it anywhere above a chart, as on `:root` for every chart of an app; `0s` turns them off there.

```css
:root {
  --mira-animation-duration: 300ms;
}
```

{{ NgDocActions.demo("AnimationsSettingsDemo") }}

For a reader whose system asks for reduced motion, nothing moves, whatever the app sets: the series are drawn where they go.

## What doesn't move

- The chart resizing, or laid out again, as its legend takes its room, or a margin, an axis' [range](/parts/cartesian/axes#a-range-of-your-own) or the y axis' `tickCount` changes: the series are drawn where they go at once.
- The axes and the grid: they take their new ticks at once, while the series move to them.
- A pie's size: as the chart resizes, or a pie's `innerRadius` or `outerRadius` changes, its slices take their new size at once.
- A series hidden in the legend, and a value that goes: gone at once.
- The cursor and the tooltip, which go to the datum under the pointer at once. The bigger dot under the pointer stays on its line as the line moves.
- A [layer of your own](/parts/cartesian/layers), unless it moves along with the series: `animationProgress` on `MiraCartesianContext`, or on `MiraPieContext` in a pie chart, tells how far they are on their way, from 0 to 1, eased, and a layer that draws what it shows that share of the way, from where it drew it to where it goes now, moves with them.

## In tests

A test that changes a chart's data and reads where a series is drawn would find it on its way. Turn animations off for a test run with `--mira-animation-duration: 0s` on `:root`, in a stylesheet the test build includes, or for one chart with `[animated]="false"`; a change is then drawn where it goes as change detection runs. End-to-end tests can ask for reduced motion instead, as Playwright's `reducedMotion: 'reduce'` does. In jsdom, which has no Web Animations, nothing moves.

## Good to know

- A stacked series that comes back on its own enters as on its first render: an area opens at its place while the area over it rises onto it, and a bar rises out of zero across the bars under it.
- A line with gaps draws each of its stretches in from its own start, all at once, and lines draw in along their own lengths, so two of them reach a datum at different moments.
- Each change starts a move from where the series are drawn. Data that changes more often than a move takes, as a live feed's, keeps them on their way, behind the data the tooltip shows: give such a chart a shorter `--mira-animation-duration`, or `[animated]="false"`.
- With server rendering, a series or a pie comes in as the browser first paints the page, at the size the server drew it at, 600 wide and 300 tall unless the chart sets them, and takes its container's size once the app has loaded.
