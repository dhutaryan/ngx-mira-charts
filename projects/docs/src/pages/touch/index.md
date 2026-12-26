A finger points at a chart as a mouse does, and what it points at stays marked once the finger is out of the way. There's nothing to set. Open this page on a phone, or in your browser's device mode, to try it:

{{ NgDocActions.demo("TouchDemo") }}

- **A tap** marks the datum there, with whatever the chart marks one with: the tooltip, the cursor, the bigger dots. The mark stays until a tap outside the chart; a tap on the chart's own legend leaves it.
- **A drag sideways** takes the mark along the data, and leaves it where the finger lifts.
- **A drag up or down** scrolls the page, and two fingers zoom it, from the chart too. Neither changes the mark.

In a pie chart, a tap marks a slice. In a [horizontal bar chart](/charts/bar-chart/horizontal-bars), whose data go down the chart as the page scrolls, a tap marks a bar.

The mark goes as the chart resizes, as when the phone is turned: something else is there then.

## Wider than the screen

Where the data need more room than a phone has, give the chart a `width` and put it in a box that scrolls sideways. A swipe then scrolls the box, and a tap marks a datum. The chart finds the box by itself:

```html
<div style="overflow-x: auto">
  <mira-bar-chart [data]="month" [width]="1200">…</mira-bar-chart>
</div>
```

{{ NgDocActions.demo("TouchWideDemo") }}

So it is with anything around a chart that scrolls sideways: a strip of cards with a chart in each, or the page itself, as when it's zoomed in. Where the chart fits, and nothing around it scrolls that way, a sideways drag is the chart's again. The y axis is part of the chart and scrolls away with it; the tooltip has the values.

If a sideways drag doesn't take the mark along in a chart that fits, look for something that sticks out past the edge of the screen: a table or a wide image, anywhere on the page, has the whole page scroll sideways, and the drag is the page's.

## A click on a tap

A tap ends with a `click`, as anywhere, and the datum is still marked as it comes, so a handler on the chart can read it, here to keep its label in a signal:

```ts
protected readonly picked = signal<string | undefined>(undefined)
```

```html
<mira-line-chart
  #chart
  [data]="day"
  (click)="picked.set(chart.active()?.label)"
>
  <mira-x-axis dataKey="hour" />
  <mira-line dataKey="solar" />
</mira-line-chart>
```

A tap on a legend in the chart is a click on the chart too, and finds the mark where it was. Where a click shows something beside a chart that fills its container, leave room for it from the start: a chart that has to give up some of its own resizes, and the mark goes.

## A part to drag

A [layer of your own](/parts/cartesian/layers) can take the finger for itself, such as a goal line with a handle to drag. Give the handle `touch-action: none` in its CSS, or the browser scrolls the page with it, and `display: block`: a shape in an svg is inline, and Chrome passes over `touch-action` on it. In a handler of its `pointermove`, the chart's `pointer()` is where the finger is, and `yScale().invert()` makes a value of it.
