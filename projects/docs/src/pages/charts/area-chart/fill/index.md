An area is filled in its line's color, its `stroke` or one from the [palette](/theming#series-colors), at an opacity of 0.1 by default: a wash that keeps the grid, and the areas behind it, in sight. `fill` paints the area in another color than its line, and `fillOpacity` sets how opaque it is, from 0 to 1. The area's line, and its dots with `dot`, keep the line's color, and so does its mark in the tooltip and the legend: an area with a `fill` but no `stroke` still takes its line's color from the palette.

## Gradient

With `gradient`, an area fades out toward zero: from its value farthest from zero, at `fillOpacity`, 0.4 by default here, to nothing at zero, or at the edge of the plot where zero is [left out](/parts/cartesian/axes#without-zero). It fades as fast below zero as above, so on the side where the area stays nearer zero, it's fainter.

{{ NgDocActions.demo("AreaGradientDemo") }}

## A gradient of your own

For a gradient of several colors, or a pattern, define it once in an svg on the page, in your app's shell, say, or, as here, in a component that's on the page once. Then set the area's `fill` to it, with `fillOpacity="1"` to keep its own opacities. Its id is the page's, not the chart's: give it one no other element on the page has. Leave `gradient` off: it fades the area's color, and a gradient of your own isn't a color.

{{ NgDocActions.demo("AreaOwnGradientDemo") }}
