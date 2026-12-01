A chart takes its colors from CSS custom properties, which you set anywhere above it, such as on `:root` or on a card:

- `--mira-axis-color`: the axes' lines and labels, and a hidden series' item in the legend;
- `--mira-grid-color`: the grid, and the tooltip's border;
- `--mira-cursor-color`: the cursor, which is a line or, in a bar chart, a band in this color at 25% opacity;
- `--mira-background`: what's behind the chart, for the ring around the dot under the pointer, and the tooltip's box.

The [tooltip](/parts/general/tooltip#colors-and-size) takes the chart's `color` for its text. Its box and border can have colors of their own, apart from the chart's: `--mira-tooltip-background` and `--mira-tooltip-border-color`. The [legend](/parts/general/legend#colors-and-size) takes the `color` around it for its text, and can gray a hidden series' item apart from the axes: `--mira-legend-inactive-color`.

The text of the tooltip and of the legend is `--mira-font-size`, `0.75rem` by default, so it follows the font size a reader sets in the browser. An app whose root font isn't 16px, as with `html { font-size: 62.5% }`, sets it once to suit.

A series has a color of its own: `stroke` on a `<mira-line>`, and `fill` on a `<mira-bar>`. Here a chart sits on a dark blue card, with all four properties set to suit it, and `color` too, for the tooltip's text.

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

## The background

`--mira-background` is `Canvas` by default: the browser's own background for the scheme, white in the light. Wherever what's behind the chart has another color, a card or the page itself, set it to that color, or the ring around the dot under the pointer won't match it. The tooltip's box takes it too, unless `--mira-tooltip-background` gives it another: a box on a background you can see through, `transparent` say, would be hard to read. These docs set it on `:root`, to their own background.
