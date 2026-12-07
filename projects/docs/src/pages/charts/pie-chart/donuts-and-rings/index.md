A pie's `innerRadius` cuts a hole in its middle, which makes it a donut. It takes px, as a number or as text such as `"40"`, or a share of the chart's radius, the largest that fits, as text such as `"60%"`:

{{ NgDocActions.demo("PieDonutDemo") }}

`outerRadius` takes the same: how far the slices reach, all the way by default. Whichever of the two is bigger is the outer edge, and a value that isn't a radius, such as `"auto"`, counts as none.

## Rings

Pies with radii of their own make rings, one around another, each cut by the values under its own key: here the year before inside, and this year outside. A datum's slices take the same color in every ring. The tooltip has a row for each ring with a slice for the datum under the pointer, named by the pie's `name`, and a pointer between the rings is over none.

{{ NgDocActions.demo("PieRingsDemo") }}

## Something in the hole

A layer of your own goes in the chart as a pie does, and draws in the svg: it extends `MiraChartLayer`, writes what it draws in an `<ng-template miraLayerContent>`, and injects `MiraPieContext` for what the chart knows, such as its `center`, its `data` and the names it hides. Here it writes the year's total in the donut's hole, less the names hidden by a click in the legend. [Layers of your own](/parts/cartesian/layers) says more about layers, in a chart with an x and a y axis.

{{ NgDocActions.demo("PieTotalDemo") }}
