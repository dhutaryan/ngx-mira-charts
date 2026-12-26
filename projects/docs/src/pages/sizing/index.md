A chart takes the size of the element it's in: its width, and its height when it has one. In an element without a height, such as a plain `<div>`, it's 300px tall. It follows that size as it changes: drag the corner of the box in a desktop browser, or resize the window.

{{ NgDocActions.demo("SizingContainerDemo") }}

## A size of your own

`width` and `height` set the size in px. Set one, and the chart keeps it, whatever its container; the other side still follows the container.

{{ NgDocActions.demo("SizingFixedDemo") }}

A chart wider than the screen goes in a box that scrolls: see [Wider than the screen](/touch#wider-than-the-screen).

CSS `width` and `height` on the chart's own element don't size it: use these inputs, or size its container. Put the space around a chart on its container as well: the chart fills its container's width, so a CSS margin at its left or right pushes it past the container. So does padding, unless the chart's `box-sizing` is `border-box`.

## Margin

`margin` is the room between the chart's edges and what it draws: 10px, and 20px on the right. Set the sides you want to change, such as `[margin]="{ right: 40 }"`. The axes take their room on top of it: by default the plot starts 70px from the left edge, past the 10px margin and the 60px y axis.

## Grids and flex rows

A chart in a grid column or a flex item that grows, such as `1fr` or `flex: 1`, takes the width it's given, narrower as well as wider: what it draws doesn't widen the column. Drag the box's corner to see them narrow.

{{ NgDocActions.demo("SizingGridDemo") }}

Placed right in the grid or the flex container, a chart fills that width even where they'd center it. A box around it that they center, such as a `<figure>`, takes its width from its content, though: see below. A chart with a `width` keeps it, and widens its column to fit.

Its height doesn't do this yet: in a flex column or in grid rows with a height, a chart grows with its row but doesn't get as short as the row ([#38](https://github.com/dhutaryan/ngx-mira-charts/issues/38)). Until that's fixed, give the item `min-height: 0`.

## Containers sized by their content

A container that takes its width from what's in it gets no width from a chart in it, and may have little or none to give: an inline-block, a float, a table cell, a box with `position: absolute` or `fixed` like a dialog or a popover, a flex item that doesn't grow, an `auto` grid column, or a box that a grid or a flex column centers. Give such a container a width, or the chart a `width`. A chart that gets no width at all draws at 600px, past its container.

## Before it's measured

On the server, in the browser's first frame and while it's hidden, a chart can't measure its container, so it draws at 600 × 300, scaled down where its container is narrower, or at its `width` and `height`. It takes its container's size as soon as it can measure it. On the server, a chart in a container with no width to give it shows nothing until then.
