import { inSidewaysScroller } from './sideways-scroller'

describe('inSidewaysScroller', () => {
  // A box on the page, 200px wide, for the markup of a spec.
  let box: HTMLElement

  beforeEach(() => {
    box = document.createElement('div')
    box.style.width = '200px'
    document.body.append(box)
  })

  afterEach(() => box.remove())

  // The element with the id `chart` in `markup`, put in the box. It has a
  // height, as a box doesn't scroll to one that has none.
  function chartIn(markup: string): Element {
    box.innerHTML = markup

    const chart = box.querySelector<HTMLElement>('#chart')

    if (!chart) throw new Error('The markup has no #chart in it.')

    chart.style.height = '20px'

    return chart
  }

  // Opens a shadow root on `host`, with `markup` in it.
  function openShadow(host: Element | null, markup: string): ShadowRoot {
    if (!host) throw new Error('There is no host for the shadow root.')

    const root = host.attachShadow({ mode: 'open' })

    root.innerHTML = markup

    return root
  }

  for (const overflow of ['auto', 'scroll']) {
    it(`is true in a box with more in it than it shows across, with overflow-x: ${overflow}`, () => {
      const chart = chartIn(`
        <div style="overflow-x: ${overflow}">
          <div id="chart" style="width: 400px"></div>
        </div>
      `)

      expect(inSidewaysScroller(chart)).toBeTrue()
    })
  }

  it('is true in a box with a border, by the room inside it', () => {
    const chart = chartIn(`
      <div style="overflow-x: auto; border: 20px solid">
        <div id="chart" style="width: 170px"></div>
      </div>
    `)

    expect(inSidewaysScroller(chart)).toBeTrue()
  })

  it('is false in a box that shows all of it', () => {
    const chart = chartIn(`
      <div style="overflow-x: auto">
        <div id="chart" style="width: 200px"></div>
      </div>
    `)

    expect(inSidewaysScroller(chart)).toBeFalse()
  })

  it('is false in a box that scrolls only up and down', () => {
    const chart = chartIn(`
      <div style="overflow-y: auto; height: 10px">
        <div id="chart"></div>
      </div>
    `)

    expect(inSidewaysScroller(chart)).toBeFalse()
  })

  for (const overflow of ['hidden', 'clip', 'visible']) {
    it(`is false in a box that doesn't scroll what's past its edge, with overflow-x: ${overflow}`, () => {
      const chart = chartIn(`
        <div style="overflow-x: ${overflow}">
          <div id="chart" style="width: 250px"></div>
        </div>
      `)

      expect(inSidewaysScroller(chart)).toBeFalse()
    })
  }

  it('is false for something that scrolls itself, in a box that does not', () => {
    const chart = chartIn(`
      <div id="chart" style="overflow-x: auto">
        <div style="width: 400px; height: 10px"></div>
      </div>
    `)

    expect(inSidewaysScroller(chart)).toBeFalse()
  })

  // A dialog written in a table that scrolls, say.
  it('is false in something fixed in the window, in a box that scrolls', () => {
    const chart = chartIn(`
      <div style="overflow-x: auto">
        <div style="width: 400px; height: 20px"></div>
        <div style="position: fixed"><div id="chart"></div></div>
      </div>
    `)

    expect(inSidewaysScroller(chart)).toBeFalse()
  })

  it('looks past a box that cuts off, as a card in a strip of cards', () => {
    const chart = chartIn(`
      <div style="display: flex; overflow-x: auto">
        <div style="flex: 0 0 100%; overflow: hidden"><div id="chart"></div></div>
        <div style="flex: 0 0 100%; height: 20px"></div>
      </div>
    `)

    expect(inSidewaysScroller(chart)).toBeTrue()
  })

  it('looks at what it is slotted into, in the shadow root of a component around it', () => {
    const chart = chartIn(`
      <div class="carousel">
        <div id="chart" style="width: 400px"></div>
      </div>
    `)

    openShadow(
      box.querySelector('.carousel'),
      '<div style="overflow-x: auto"><slot></slot></div>',
    )

    expect(inSidewaysScroller(chart)).toBeTrue()
  })

  it('looks out of the shadow root it is in', () => {
    chartIn(`
      <div style="overflow-x: auto">
        <div id="chart" class="card" style="width: 400px"></div>
      </div>
    `)

    const root = openShadow(box.querySelector('.card'), '<div></div>')

    expect(inSidewaysScroller(root.firstElementChild!)).toBeTrue()
  })

  // The page is its root element and its body: the root takes the body's
  // overflow for its own, unless it has one.
  describe('on the page itself', () => {
    const { documentElement: root, body } = document

    // The runner's report has the body scroll.
    beforeEach(() => (body.style.overflow = 'visible'))

    afterEach(() => {
      root.style.overflow = ''
      body.style.overflow = ''
      body.style.marginRight = ''
    })

    it('is true where the page is wider than its window', () => {
      box.style.width = '5000px'

      expect(inSidewaysScroller(chartIn('<div id="chart"></div>'))).toBeTrue()
    })

    for (const part of [root, body]) {
      for (const overflow of ['hidden', 'clip']) {
        it(`is false where it is wider, with overflow: ${overflow} on its ${part.localName}`, () => {
          part.style.overflow = overflow
          box.style.width = '5000px'

          expect(
            inSidewaysScroller(chartIn('<div id="chart"></div>')),
          ).toBeFalse()
        })
      }
    }

    it('is true for something fixed in the window too, where the page is wider', () => {
      box.style.width = '5000px'
      box.style.height = '20px'

      const chart = chartIn(
        '<div style="position: fixed"><div id="chart"></div></div>',
      )

      expect(inSidewaysScroller(chart)).toBeTrue()
    })

    it('is true while it is zoomed in, told not to scroll too', () => {
      const zoom = spyOnProperty(VisualViewport.prototype, 'scale')
      const chart = chartIn('<div id="chart"></div>')

      root.style.overflow = 'hidden'

      expect(inSidewaysScroller(chart)).toBeFalse()

      zoom.and.returnValue(1.5)

      expect(inSidewaysScroller(chart)).toBeTrue()

      zoom.and.returnValue(1)

      expect(inSidewaysScroller(chart)).toBeFalse()
    })

    it('is false where its body is too narrow, and the page is not', () => {
      body.style.overflow = 'auto'
      body.style.marginRight = '100px'
      box.style.width = `${body.clientWidth + 50}px`

      expect(inSidewaysScroller(chartIn('<div id="chart"></div>'))).toBeFalse()
    })

    it('is true where its body scrolls apart from it', () => {
      root.style.overflow = 'hidden'
      body.style.overflow = 'auto'
      box.style.width = '5000px'

      expect(inSidewaysScroller(chartIn('<div id="chart"></div>'))).toBeTrue()
    })
  })
})
