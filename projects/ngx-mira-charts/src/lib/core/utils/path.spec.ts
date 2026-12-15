import {
  type AreaPoint,
  type Point,
  areaPath,
  linePath,
  polarOf,
  slicePath,
} from './path'

function p(x: number, y: number): Point {
  return { x, y }
}

// The commands of a path, with their numbers: 'M0,10C1,2 3,4 5,6' gives
// [['M', 0, 10], ['C', 1, 2, 3, 4, 5, 6]].
function commands(d: string): Array<[string, ...number[]]> {
  return Array.from(
    d.matchAll(/([MLC])([^MLC]*)/g),
    ([, name, numbers]): [string, ...number[]] => [
      name,
      ...numbers.split(/[ ,]/).map(Number),
    ],
  )
}

describe('linePath', () => {
  it('draws straight segments through the points', () => {
    expect(linePath([p(0, 10), p(50, 30), p(100, 20)], 'linear')).toBe(
      'M0,10L50,30L100,20',
    )
  })

  it('breaks the line at a null, and picks it up at the next point', () => {
    expect(
      linePath([p(0, 10), p(10, 20), null, p(30, 40), p(40, 50)], 'linear'),
    ).toBe('M0,10L10,20M30,40L40,50')
  })

  it('takes nulls at the ends and nulls in a row as no more than a break', () => {
    const points = [
      null,
      p(0, 10),
      p(10, 20),
      null,
      null,
      p(30, 40),
      p(40, 50),
      null,
    ]

    expect(linePath(points, 'linear')).toBe('M0,10L10,20M30,40L40,50')
  })

  it('draws nothing without points', () => {
    expect(linePath([], 'linear')).toBe('')
    expect(linePath([null, null], 'monotone')).toBe('')
  })

  it('rounds to the hundredth of a px', () => {
    expect(linePath([p(0.123, 4.567), p(10.554, -2.3456)], 'linear')).toBe(
      'M0.12,4.57L10.55,-2.35',
    )
  })
})

// The exact paths below are what d3-shape's line() with curveMonotoneX draws
// for the same points, to the hundredth.
describe('linePath, monotone', () => {
  // In the svg's y, which grows down the screen: up gently, steeply, gently
  // again, then down and up. Steep steps beside gentle ones are where a curve
  // overshoots most easily; it turns at 12 and at 2.
  const points = [p(0, 0), p(10, 1), p(11, 11), p(21, 12), p(31, 2), p(41, 5)]

  it('goes through every point, a cubic Bézier from each to the next', () => {
    const [start, ...segments] = commands(linePath(points, 'monotone'))

    expect(start).toEqual(['M', 0, 0])
    expect(segments.map(([name]) => name)).toEqual(['C', 'C', 'C', 'C', 'C'])
    expect(segments.map((segment) => segment.slice(-2))).toEqual(
      points.slice(1).map(({ x, y }) => [x, y]),
    )
  })

  it('goes neither above nor below the two points of a segment', () => {
    const [, ...segments] = commands(linePath(points, 'monotone'))

    segments.forEach(([, , y1, , y2], index) => {
      const low = Math.min(points[index].y, points[index + 1].y)
      const high = Math.max(points[index].y, points[index + 1].y)

      for (const y of [y1, y2]) {
        expect(y).toBeGreaterThanOrEqual(low)
        expect(y).toBeLessThanOrEqual(high)
      }
    })
  })

  it('is flat where the data turns', () => {
    const [, ...segments] = commands(linePath(points, 'monotone'))

    for (const turn of [3, 4]) {
      // The control points on either side of the point are level with it.
      expect(segments[turn - 1][4]).toBe(points[turn].y)
      expect(segments[turn][2]).toBe(points[turn].y)
    }
  })

  it('draws the curve d3-shape draws', () => {
    expect(linePath([p(0, 0), p(10, 10), p(20, 0)], 'monotone')).toBe(
      'M0,0C3.33,5 6.67,10 10,10C13.33,10 16.67,5 20,0',
    )
    // Steps of uneven width: the tangent at 10 weighs the slope on each side
    // by the width of the other.
    expect(linePath([p(0, 0), p(10, 10), p(40, 25)], 'monotone')).toBe(
      'M0,0C3.33,3.54 6.67,7.08 10,10C20,18.75 30,21.88 40,25',
    )

    // The six points above upside down: each slope falls where theirs rises.
    const upsideDown = points.map(({ x, y }) => p(x, 12 - y))

    expect(linePath(upsideDown, 'monotone')).toBe(
      'M0,12C3.33,11.83 6.67,11.67 10,11C10.33,10.93 10.67,1.07 11,1' +
        'C14.33,0.33 17.67,0 21,0C24.33,0 27.67,10 31,10C34.33,10 37.67,8.5 41,7',
    )
  })

  it('draws a straight line through two points', () => {
    expect(linePath([p(0, 10), p(100, 20)], 'monotone')).toBe('M0,10L100,20')
  })

  it('breaks at a null, as a straight line does', () => {
    const points = [p(0, 0), p(10, 10), p(20, 0), null, p(40, 0), p(50, 10)]

    expect(linePath(points, 'monotone')).toBe(
      'M0,0C3.33,5 6.67,10 10,10C13.33,10 16.67,5 20,0M40,0L50,10',
    )
  })

  it('draws no NaN where the points share an x, as on a plot 0 px wide', () => {
    expect(linePath([p(5, 1), p(5, 2), p(5, 3)], 'monotone')).toBe(
      'M5,1C5,1 5,2 5,2C5,2 5,3 5,3',
    )
  })
})

describe('linePath, at the sides of the plot', () => {
  // From 10 to 110 across.
  const plot = { left: 10, top: 0, width: 100, height: 50 }

  it('is cut right at them', () => {
    expect(linePath([p(0, 0), p(50, 50), p(150, 0)], 'linear', plot)).toBe(
      'M10,10L50,50L110,20',
    )
  })

  it('runs across from one side to the other', () => {
    expect(linePath([p(-90, 0), p(210, 30)], 'linear', plot)).toBe(
      'M10,10L110,20',
    )
  })

  it('comes in parts where it leaves and comes back', () => {
    expect(linePath([p(50, 10), p(150, 20), p(90, 30)], 'linear', plot)).toBe(
      'M50,10L110,16M110,26.67L90,30',
    )
  })

  it('draws nothing past them, nor of a line that only comes up to one', () => {
    for (const points of [
      [p(-20, 0), p(0, 10)],
      [p(120, 0), p(140, 10), p(160, 20)],
      [p(-20, 0), p(10, 10)],
      [p(-20, 0), p(10, 10), p(-20, 20)],
      [p(0, 10), p(0, 20)],
      [p(0, 10)],
    ]) {
      expect(linePath(points, 'linear', plot)).toBe('')
    }
  })

  it('starts at a point right at a side, with none before it', () => {
    expect(linePath([p(-20, 0), p(10, 10), p(50, 20)], 'linear', plot)).toBe(
      'M10,10L50,20',
    )
  })

  // 110.00000000000001, as the noise of floating point puts a value at the end
  // of its axis.
  it('keeps what goes right along a side, and a point alone there', () => {
    const right = 110 + 1e-13

    expect(
      linePath([p(60, 0), p(right, 10), p(right, 40)], 'linear', plot),
    ).toBe('M60,0L110,10L110,40')
    expect(linePath([p(right, 10)], 'linear', plot)).toBe('M110,10')
    // After a stretch that's cut, too.
    expect(
      linePath([p(-10, 0), p(10, 10), p(10, 40), p(60, 0)], 'linear', plot),
    ).toBe('M10,10L10,40L60,0')
  })

  // Flat at every point, where it turns, so a third of the way from one to the
  // next, it's 7/27 of the way along y.
  it('cuts a curve without bending it', () => {
    const points = [p(-170, 120), p(-50, 0), p(70, 120), p(190, 0), p(310, 120)]

    expect(linePath(points, 'monotone', plot)).toBe(
      'M10,60C30,90 50,120 70,120C83.33,120 96.67,106.67 110,88.89',
    )
  })

  // From a quarter of the way to two thirds of it.
  it('cuts a single stretch of a curve at both', () => {
    const points = [p(-170, 120), p(-50, 0), p(190, 240), p(310, 0)]

    expect(linePath(points, 'monotone', plot)).toBe(
      'M10,37.5C43.33,75 76.67,133.33 110,177.78',
    )
  })
})

// A point of an area, over its base.
function a(x: number, y: number, base: number): AreaPoint {
  return { x, y, base }
}

// d3-shape's area() with the same curve and the same y0 per point draws the
// same paths, to the hundredth: checked against d3-shape 3.2.1.
describe('areaPath', () => {
  it('draws the line, then on to the base of its last point and back through the bases, closed', () => {
    expect(
      areaPath([a(0, 10, 40), a(50, 30, 40), a(100, 20, 40)], 'linear'),
    ).toBe('M0,10L50,30L100,20L100,40L50,40L0,40Z')
  })

  it('takes a base of its own for each point, as a stacked area rests on the one before it', () => {
    expect(areaPath([a(0, 10, 50), a(10, 5, 40), a(20, 8, 45)], 'linear')).toBe(
      'M0,10L10,5L20,8L20,45L10,40L0,50Z',
    )
  })

  it('runs back through the bases on the curve of the line', () => {
    expect(
      areaPath([a(0, 0, 20), a(10, 10, 20), a(20, 0, 20)], 'monotone'),
    ).toBe(
      'M0,0C3.33,5 6.67,10 10,10C13.33,10 16.67,5 20,0' +
        'L20,20C16.67,20 13.33,20 10,20C6.67,20 3.33,20 0,20Z',
    )
  })

  // So the area above a stacked area meets its line with no gap: each segment
  // of the bases, drawn backwards, is a segment of the line through them.
  it('draws its bases backwards on the very curve a line draws through them forwards', () => {
    const below = [p(0, 50), p(10, 30), p(25, 42), p(40, 20), p(60, 35)]
    const line = commands(linePath(below, 'monotone')).slice(1)
    const area = commands(
      areaPath(
        below.map(({ x, y }) => a(x, y - 15, y)),
        'monotone',
      ).replace(/Z$/, ''),
    )
    // The bases' curves: after the move, the curves along the tops and the
    // step down to the last base.
    const bases = area.slice(below.length + 1)

    expect(bases.length).toBe(line.length)

    bases.forEach(([name, ...numbers], index) => {
      const [, x1, y1, x2, y2] = line[line.length - 1 - index]
      const start = below[below.length - 2 - index]

      expect(name).toBe('C')
      expect(numbers).toEqual([x2, y2, x1, y1, start.x, start.y])
    })
  })

  it('closes each stretch between the nulls on its own', () => {
    const points = [
      null,
      a(0, 10, 60),
      a(10, 20, 55),
      null,
      null,
      a(30, 40, 60),
      a(40, 50, 58),
      a(50, 45, 60),
      null,
    ]

    expect(areaPath(points, 'linear')).toBe(
      'M0,10L10,20L10,55L0,60ZM30,40L40,50L50,45L50,60L40,58L30,60Z',
    )
  })

  // A value alone between two gaps fills a shape with no width: #18 is open
  // for it to show. Its stretch still starts at its value, or a path that
  // begins with it would be invalid, and draw none of the stretches after it.
  it('fills nothing for a point alone, a shape with no width', () => {
    const points = [a(5, 10, 60), null, a(20, 30, 60), a(30, 40, 60)]

    for (const curve of ['linear', 'monotone'] as const) {
      expect(areaPath(points, curve)).toBe(
        'M5,10L5,60ZM20,30L30,40L30,60L20,60Z',
      )
    }
  })

  it('draws nothing without points', () => {
    expect(areaPath([], 'linear')).toBe('')
    expect(areaPath([null, null], 'monotone')).toBe('')
  })

  it('is cut at the sides of the plot, its line and its bases at the same places', () => {
    const plot = { left: 10, top: 0, width: 100, height: 50 }

    expect(
      areaPath([a(0, 0, 50), a(50, 50, 40), a(150, 0, 50)], 'linear', plot),
    ).toBe('M10,10L50,50L110,20L110,46L50,40L10,48Z')
    // In shapes of their own, where it leaves and comes back.
    expect(
      areaPath([a(50, 10, 50), a(150, 20, 50), a(90, 30, 50)], 'linear', plot),
    ).toBe('M50,10L110,16L110,50L50,50ZM110,26.67L90,30L90,50L110,50Z')
  })

  it('rounds the corners on the base to the hundredth of a px', () => {
    expect(areaPath([a(0, 1, 33.333), a(10.004, 2, 33.333)], 'linear')).toBe(
      'M0,1L10,2L10,33.33L0,33.33Z',
    )
  })
})

describe('slicePath', () => {
  // The whole circle of radius 100, as two halves.
  const circle = 'M0,-100A100,100,0,1,1,0,100A100,100,0,1,1,0,-100Z'

  it('draws a slice from the middle out to its radius, clockwise between its angles from 12 o’clock', () => {
    expect(slicePath(0, 100, 0, Math.PI / 2)).toBe(
      'M0,0L0,-100A100,100,0,0,1,100,0Z',
    )
    expect(slicePath(0, 100, Math.PI / 2, Math.PI)).toBe(
      'M0,0L100,0A100,100,0,0,1,0,100Z',
    )
  })

  // An arc's center is worked out from its ends: past a quarter of the
  // circle, their rounding moves it.
  it('goes round past a quarter of the circle a quarter at most at a time', () => {
    expect(slicePath(0, 100, 0, Math.PI)).toBe(
      'M0,0L0,-100A100,100,0,0,1,100,0A100,100,0,0,1,0,100Z',
    )
    expect(slicePath(0, 100, 0, (3 * Math.PI) / 2)).toBe(
      'M0,0L0,-100A100,100,0,0,1,100,0A100,100,0,0,1,0,100' +
        'A100,100,0,0,1,-100,0Z',
    )
    expect(slicePath(0, 100, 0, Math.PI / 2 + 0.2)).toBe(
      'M0,0L0,-100A100,100,0,0,1,77.42,-63.3A100,100,0,0,1,98.01,19.87Z',
    )
  })

  it('draws a slice of the whole circle as the circle, from wherever it starts', () => {
    expect(slicePath(0, 100, 0, 2 * Math.PI)).toBe(circle)
    expect(slicePath(0, 100, 1, 1 + 2 * Math.PI)).toBe(circle)
  })

  // The ends of its arc would meet, and an arc whose ends meet draws nothing.
  it('draws a slice short of the whole circle by less than a hundredth of a px as the circle', () => {
    expect(slicePath(0, 100, 0, 2 * Math.PI - 1e-9)).toBe(circle)
    expect(slicePath(0, 100, 0, 2 * Math.PI - 0.001)).toBe(
      'M0,0L0,-100A100,100,0,0,1,100,-0.02A100,100,0,0,1,0.05,100' +
        'A100,100,0,0,1,-100,0.07A100,100,0,0,1,-0.1,-100Z',
    )
  })

  it('draws a slice thinner than a hundredth of a px with no width, not as the circle', () => {
    expect(slicePath(0, 100, 1, 1 + 1e-9)).toBe(
      'M0,0L84.15,-54.03A100,100,0,0,1,84.15,-54.03Z',
    )
  })

  it('rounds to hundredths of a px', () => {
    expect(slicePath(0, 33.333, 0, 1)).toBe(
      'M0,0L0,-33.33A33.33,33.33,0,0,1,28.05,-18.01Z',
    )
  })

  it('draws a slice of the ring between its radii, back along the hole', () => {
    expect(slicePath(50, 100, 0, Math.PI / 2)).toBe(
      'M0,-100A100,100,0,0,1,100,0L50,0A50,50,0,0,0,0,-50Z',
    )
  })

  it('takes the bigger radius as the outer edge', () => {
    expect(slicePath(100, 50, 0, Math.PI / 2)).toBe(
      'M0,-100A100,100,0,0,1,100,0L50,0A50,50,0,0,0,0,-50Z',
    )
  })

  it('goes back along the hole the other way, a quarter at most at a time', () => {
    expect(slicePath(50, 100, 0, (3 * Math.PI) / 2)).toBe(
      'M0,-100A100,100,0,0,1,100,0A100,100,0,0,1,0,100' +
        'A100,100,0,0,1,-100,0L-50,0' +
        'A50,50,0,0,0,0,50A50,50,0,0,0,50,0A50,50,0,0,0,0,-50Z',
    )
  })

  it('draws a slice of the whole ring as the ring, its hole going round the other way', () => {
    expect(slicePath(50, 100, 0, 2 * Math.PI)).toBe(
      'M0,-100A100,100,0,1,1,0,100A100,100,0,1,1,0,-100Z' +
        'M0,-50A50,50,0,1,0,0,50A50,50,0,1,0,0,-50Z',
    )
  })

  // Its hole's ends meet, but its edge's don't: one arc round the hole would
  // draw nothing, and fill it.
  it('keeps the hole of a slice a hair short of the whole ring', () => {
    expect(slicePath(10, 100, 0, 2 * Math.PI - 0.0002)).toBe(
      'M0,-100A100,100,0,0,1,100,0A100,100,0,0,1,0.01,100' +
        'A100,100,0,0,1,-100,0.01A100,100,0,0,1,-0.02,-100L0,-10' +
        'A10,10,0,0,0,-10,0A10,10,0,0,0,0,10A10,10,0,0,0,10,0' +
        'A10,10,0,0,0,0,-10Z',
    )
  })

  it('draws a slice from the middle with a hole of less than a hundredth of a px', () => {
    expect(slicePath(0.004, 100, 0, Math.PI / 2)).toBe(
      'M0,0L0,-100A100,100,0,0,1,100,0Z',
    )
  })
})

describe('polarOf', () => {
  it('gives the angle clockwise from 12 o’clock, from 0 up to the whole circle, and the distance', () => {
    expect(
      [
        [0, -10],
        [10, 0],
        [0, 10],
        [-10, 0],
      ].map(([x, y]) => polarOf(x, y)),
    ).toEqual([
      { angle: 0, distance: 10 },
      { angle: Math.PI / 2, distance: 10 },
      { angle: Math.PI, distance: 10 },
      { angle: (3 * Math.PI) / 2, distance: 10 },
    ])
    // At 0,0 itself, any angle will do.
    expect(polarOf(0, 0).distance).toBe(0)
  })
})
