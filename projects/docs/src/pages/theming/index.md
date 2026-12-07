A chart takes its colors from CSS custom properties, which you set anywhere above it, such as on `:root` or on a card:

- `--mira-axis-color`: the axes' lines and labels, and a hidden item in the legend, a series' or a pie chart's name;
- `--mira-grid-color`: the grid, and the tooltip's border;
- `--mira-cursor-color`: the cursor, which is a line or, in a bar chart, a band in this color at 25% opacity;
- `--mira-background`: what's behind the chart, for the ring around the dot under the pointer, the thin line between a pie's slices, and the tooltip's box;
- `--mira-palette-color-1` to `--mira-palette-color-8`: the colors of the series, or of a pie chart's names, as [Series colors](/theming#series-colors) says.

The [tooltip](/parts/general/tooltip#colors-and-size) takes the chart's `color` for its text. Its box and border can have colors of their own, apart from the chart's: `--mira-tooltip-background` and `--mira-tooltip-border-color`. The [legend](/parts/general/legend#colors-and-size) takes the `color` around it for its text, and can gray a hidden series' item apart from the axes: `--mira-legend-inactive-color`.

How long the animations take is `--mira-animation-duration`, on [Animations](/animations).

The text of the tooltip and of the legend is `--mira-font-size`, `0.75rem` by default, so it follows the font size a reader sets in the browser. An app whose root font isn't 16px, as with `html { font-size: 62.5% }`, sets it once to suit.

A series takes a color from the [palette](/theming#series-colors), unless it has one of its own: `stroke` on a `<mira-line>` or a `<mira-area>`, and `fill` on a `<mira-bar>`. Here a chart sits on a dark blue card, with the axis, grid, cursor and background colors set to suit it, and `color` too, for the tooltip's text.

{{ NgDocActions.demo("ThemingCardDemo") }}

## Light and dark

Left unset, the properties follow the `color-scheme` the chart is in: light by default, dark under `color-scheme: dark`, and the system's under `light dark`. Browsers without `light-dark()` (Chrome before 123, Firefox before 120, Safari before 17.5) take the light colors. The same chart, in a box of each scheme:

{{ NgDocActions.demo("ThemingSchemeDemo") }}

If your app switches to its dark theme with a class rather than with `color-scheme`, set `color-scheme: dark` along with the class, or set the properties yourself. These docs do the first: their theme switch puts `data-theme="dark"` or `data-theme="auto"` on `<html>`, and two rules turn it into a color scheme:

```css
:root[data-theme='dark'] {
  color-scheme: dark;
}

:root[data-theme='auto'] {
  color-scheme: light dark;
}
```

## Series colors

A series without a color of its own takes one from the palette: eight colors, given to the series in the order they're written, each with a step of its own for the dark. Next to each other, in this order, they stay apart for readers who can't tell red from green too. Here none of the bars has a `fill`:

{{ NgDocActions.demo("ThemingPaletteDemo") }}

Each series keeps its color while it's in the chart. A hidden series keeps it too, and has it again once it's shown; meanwhile its item in the legend is gray. A series that's taken out, as the button takes cooking out, leaves its color to the next one that comes, and one that comes back is a new one: it takes the first color no series has, which for cooking here is its own again, as no series came in between. A series with a color of its own takes none from the palette, so the series after it go on from the color before.

In a pie chart, the palette's colors go to the names of the data, in the order the names come, and a name keeps its color as a series does, hidden too. The pie chart's [Colors](/charts/pie-chart/overview#colors) says more, with what to do past the eighth name, where a slice can meet one of the same color.

The palette's colors are CSS custom properties too, `--mira-palette-color-1` to `--mira-palette-color-8`. Set your own, with a step for the dark through `light-dark()` where a color needs one. Browsers without `light-dark()` can't read such a value, and draw no color at all: for them, set the plain light color first, and the `light-dark()` one under `@supports (color: light-dark(#000, #fff))`, as the theme does.

```css
:root {
  --mira-palette-color-1: light-dark(#1d4ed8, #60a5fa);
  --mira-palette-color-2: light-dark(#c2410c, #fb923c);
}
```

Past the eighth, a series takes `--mira-palette-color-9` and on where they're set, and the palette's colors from the first again where they aren't. These four go on from the eight, checked along with them:

```css
:root {
  --mira-palette-color-9: #0891b2;
  --mira-palette-color-10: light-dark(#9f1239, #e11d48);
  --mira-palette-color-11: light-dark(#6b21a8, #9333ea);
  --mira-palette-color-12: light-dark(#92400e, #b45309);
}
```

Set them on an element around the chart and any legend out of it, as `:root` is: set on the chart alone, they don't reach a [legend out of the chart](/parts/general/legend#a-legend-out-of-the-chart). In a template of your own, a color from the palette comes as a `var()`, the `color` of a `LegendItem` or a `TooltipItem`, which takes its value in the chart and in its legend: use it in CSS there, as the legend's icons and the tooltip's swatches do.

Four of the light colors, the orange, the aqua, the yellow and the pink, stand at less than 3:1 against white, so a thin line in one of them is faint on a white page: where a series has to stand out, give it a color of your own.

## The background

`--mira-background` is `Canvas` by default: the browser's own background for the scheme, white in the light. Wherever what's behind the chart has another color, a card or the page itself, set it to that color, or the ring around the dot under the pointer won't match it, nor the line that keeps a pie's slices apart. The tooltip's box takes it too, unless `--mira-tooltip-background` gives it another: a box on a background you can see through, `transparent` say, would be hard to read. These docs set it on `:root`, to their own background.
