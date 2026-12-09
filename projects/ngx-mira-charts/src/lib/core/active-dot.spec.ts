import {
  type RenderedChart,
  pointAt,
  renderChart,
  shapeAt,
} from '../../spec-helpers/chart'

// You don't write the bigger dot yourself: a line draws it, on its value
// under the pointer, and an area draws the same one. It's drawn here by a
// line.
describe('ActiveDot', () => {
  const day = [
    { hour: '06', solar: 3 },
    { hour: '12', solar: 87 },
    { hour: '18', solar: 40 },
  ]

  // A line of `day` in a 400 by 200 chart, in a div with `style`, for what
  // the chart inherits, with the pointer at noon: the dot goes on 87.
  async function render(style = ''): Promise<RenderedChart> {
    const rendered = await renderChart(
      `
        <div [style]="style">
          <mira-line-chart [data]="day" [width]="400" [height]="200">
            <mira-line dataKey="solar" stroke="#d97706" />
          </mira-line-chart>
        </div>
      `,
      { day, style },
    )

    await pointAt(rendered, 200, 100)

    return rendered
  }

  function circleOf(svg: SVGSVGElement, name: string): SVGCircleElement {
    const circle = svg.querySelector<SVGCircleElement>(`circle.${name}`)

    if (!circle) throw new Error(`There is no circle.${name}.`)

    return circle
  }

  it('draws a dot over a bigger halo, both at the value and in its color', async () => {
    const rendered = await render()
    const center = {
      x: rendered.chart.positions()[1]!,
      y: rendered.chart.yScale()(87),
    }
    const dot = circleOf(rendered.svg, 'mira-active-dot')
    const halo = circleOf(rendered.svg, 'mira-active-dot-halo')

    for (const circle of [dot, halo]) {
      expect({
        x: Number(circle.getAttribute('cx')),
        y: Number(circle.getAttribute('cy')),
      }).toEqual(center)
      expect(circle.getAttribute('fill')).toBe('#d97706')
    }

    expect(Number(halo.getAttribute('r'))).toBeGreaterThan(
      Number(dot.getAttribute('r')),
    )
    // The dot is drawn over the halo, so its ring isn't tinted.
    expect(halo.nextElementSibling).toBe(dot)
    expect(getComputedStyle(halo).fillOpacity).toBe('0.25')
  })

  it('rings the dot in --mira-background', async () => {
    const rendered = await render('--mira-background: rgb(1, 2, 3)')
    const style = getComputedStyle(circleOf(rendered.svg, 'mira-active-dot'))

    expect(style.stroke).toBe('rgb(1, 2, 3)')
    expect(style.strokeWidth).toBe('2px')
  })

  for (const scheme of ['light', 'dark']) {
    it(`rings the dot in the page's own background without it, ${scheme}`, async () => {
      // What the browser paints a page in that scheme with.
      const page = document.createElement('div')

      page.style.cssText = `color-scheme: ${scheme}; background-color: Canvas`
      document.body.append(page)

      try {
        const rendered = await render(`color-scheme: ${scheme}`)

        expect(
          getComputedStyle(circleOf(rendered.svg, 'mira-active-dot')).stroke,
        ).toBe(getComputedStyle(page).backgroundColor)
      } finally {
        page.remove()
      }
    })
  }

  it('lets the pointer through the dot and its halo, to what is under them', async () => {
    const rendered = await render()
    const x = rendered.chart.positions()[1]!
    const y = rendered.chart.yScale()(87)

    // Under the dot, the line's own dot; under the halo, beside it, the svg
    // itself.
    expect(shapeAt(rendered, x, y)?.getAttribute('class')).toBe('mira-line-dot')
    expect(shapeAt(rendered, x + 8, y)).toBe(rendered.svg)
  })

  it("lets the pointer through even where a page's rule gives its circles the pointer", async () => {
    // As specific as a rule like `.chart circle`.
    const rule = document.createElement('style')

    rule.textContent = '[role="img"] circle { pointer-events: all; }'
    document.head.append(rule)

    try {
      const rendered = await render()
      const x = rendered.chart.positions()[1]!
      const y = rendered.chart.yScale()(87)

      expect(shapeAt(rendered, x + 8, y)).toBe(rendered.svg)
    } finally {
      rule.remove()
    }
  })
})
