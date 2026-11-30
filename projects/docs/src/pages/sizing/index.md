A chart takes the size of the element it's in: its width, and its height when it has one. In an element without a height, such as a plain `<div>`, it's 300px tall. It follows that size as it changes: drag the corner of the box in a desktop browser, or resize the window.

{{ NgDocActions.demo("SizingContainerDemo") }}

## A size of your own

`width` and `height` set the size in px. Set one, and the chart keeps it, whatever its container; the other side still follows the container.

{{ NgDocActions.demo("SizingFixedDemo") }}

## Margin

`margin` is the room between the chart's edges and what it draws: 10px, and 20px on the right. Set the sides you want to change, such as `[margin]="{ right: 40 }"`. The axes take their room on top of it: by default the plot starts 70px from the left edge, past the 10px margin and the 60px y axis.

## Containers sized by their content

A chart takes its width from its container. A container that takes its width from what's in it, such as an inline-block, a float, or an absolutely positioned box like a dialog or a popover, has none to give: the chart holds it at its own width, 600px at first. Give such a container a width.

A CSS grid column or a flex item grows with the chart, but doesn't shrink back yet ([#30](https://github.com/dhutaryan/ngx-mira-charts/issues/30)). Until that's fixed, give the item `min-width: 0`.

## Before it's measured

On the server, in the browser's first frame and while it's hidden, a chart can't measure its container, so it draws at 600 × 300, or at its `width` and `height`. It takes its container's size as soon as it can measure it.
