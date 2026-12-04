import type { AreaPoint, Point } from './path'
import { millisecondsOf, pointsBetween, staysPut } from './tween'

describe('staysPut', () => {
  type Plotted = AreaPoint & { readonly value: number | null }

  const point = { x: 0, y: 10, base: 40, width: 8 }
  const other = { x: 50, y: 20, base: 40, width: 8 }

  it('takes points in the same places as staying put, whatever else they carry', () => {
    const a: Plotted[] = [{ x: 0, y: 10, base: 40, value: 3 }]
    const b: Plotted[] = [{ x: 0, y: 10, base: 40, value: null }]

    expect(staysPut(a, b)).toBeTrue()
    expect(staysPut([point, null], [point, null])).toBeTrue()
    expect(staysPut([], [])).toBeTrue()
  })

  it('takes points that come or go alone as staying put', () => {
    expect(staysPut([point], [point, other])).toBeTrue()
    expect(staysPut([point, other], [point])).toBeTrue()
    expect(staysPut([point, null], [point, other])).toBeTrue()
    expect(staysPut([point, other], [point, null])).toBeTrue()
  })

  it('takes a series shown again or hidden as staying put', () => {
    expect(staysPut([], [point, other])).toBeTrue()
    expect(staysPut([null, null], [point, other])).toBeTrue()
    expect(staysPut([point, other], [])).toBeTrue()
  })

  it('tells a point that moves to another x, y, base or width apart', () => {
    expect(staysPut([point], [{ ...point, x: 1 }])).toBeFalse()
    expect(staysPut([point], [{ ...point, y: 11 }])).toBeFalse()
    expect(staysPut([point], [{ ...point, base: 41 }])).toBeFalse()
    expect(staysPut([point], [{ ...point, width: 9 }])).toBeFalse()
  })

  it('tells a point that moves apart, among others that come or go', () => {
    expect(staysPut([point, null], [{ ...point, y: 11 }, other])).toBeFalse()
    expect(staysPut([null, point], [other, { ...point, y: 11 }])).toBeFalse()
  })
})

describe('millisecondsOf', () => {
  it('reads ms and seconds', () => {
    expect(millisecondsOf('500ms')).toBe(500)
    expect(millisecondsOf('0.5s')).toBe(500)
    // As a production build's CSS minifier writes 500ms: `.5s`.
    expect(millisecondsOf('.5s')).toBe(500)
    expect(millisecondsOf('2s')).toBe(2000)
    expect(millisecondsOf('1e3ms')).toBe(1000)
  })

  it('reads a time around spaces, and its unit in capitals', () => {
    expect(millisecondsOf(' 300ms ')).toBe(300)
    expect(millisecondsOf('300MS')).toBe(300)
    expect(millisecondsOf('1.5S')).toBe(1500)
  })

  it('takes no time from 0s, a time below zero, or what is not a time', () => {
    expect(millisecondsOf('0s')).toBe(0)
    expect(millisecondsOf('0ms')).toBe(0)
    expect(millisecondsOf('-1s')).toBe(0)
    expect(millisecondsOf('500')).toBe(0)
    expect(millisecondsOf('fast')).toBe(0)
    expect(millisecondsOf('')).toBe(0)
  })
})

describe('pointsBetween', () => {
  const from: Point[] = [
    { x: 0, y: 100 },
    { x: 50, y: 20 },
  ]
  const to: Point[] = [
    { x: 10, y: 0 },
    { x: 60, y: 60 },
  ]

  it('starts at the points of from, and ends at the points of to', () => {
    expect(pointsBetween(from, to, 0)).toEqual(from)
    expect(pointsBetween(from, to, 1)).toEqual(to)
  })

  it('takes each point t of the way, along x and along y', () => {
    expect(pointsBetween(from, to, 0.25)).toEqual([
      { x: 2.5, y: 75 },
      { x: 52.5, y: 30 },
    ])
  })

  it('starts exactly at from and ends exactly at to, whatever the decimals', () => {
    const start = [{ x: 0.1, y: 0.7 }]
    const end = [{ x: 0.3, y: 0.1 }]

    // From 0.7, 0.1 is 0.09999999999999998 by `a + (b - a) * t`.
    expect(pointsBetween(start, end, 0)).toEqual([{ x: 0.1, y: 0.7 }])
    expect(pointsBetween(start, end, 1)).toEqual([{ x: 0.3, y: 0.1 }])
  })

  it("takes an area's base along with its point", () => {
    const start: AreaPoint[] = [{ x: 0, y: 40, base: 100 }]
    const end: AreaPoint[] = [{ x: 20, y: 80, base: 60 }]

    expect(pointsBetween(start, end, 0)).toEqual(start)
    expect(pointsBetween(start, end, 0.25)).toEqual([{ x: 5, y: 50, base: 90 }])
    expect(pointsBetween(start, end, 1)).toEqual(end)
  })

  it('keeps what stays put exactly where it is, all along', () => {
    // Taken from 0.1 to 0.1 by the sum, it would be 0.10000000000000002 at
    // 0.18.
    const [point] = pointsBetween(
      [{ x: 0.1, y: 40, base: 0.1 }],
      [{ x: 0.1, y: 80, base: 0.1 }],
      0.18,
    )

    expect(point).toEqual({ x: 0.1, y: 47.2, base: 0.1 })
  })

  it("takes a bar's width along with its point", () => {
    type Bar = AreaPoint & { readonly width: number }

    const start: Bar[] = [{ x: 0, y: 40, base: 100, width: 20 }]
    const end: Bar[] = [{ x: 40, y: 80, base: 100, width: 10 }]

    expect(pointsBetween(start, end, 0.25)).toEqual([
      { x: 10, y: 50, base: 100, width: 17.5 },
    ])
    expect(pointsBetween(start, end, 1)).toEqual(end)
  })

  it('keeps the rest of what a point carries from to', () => {
    type Plotted = Point & { readonly value: number | null }

    const start: Plotted[] = [{ x: 0, y: 40, value: 3 }]
    const end: Plotted[] = [{ x: 0, y: 80, value: null }]

    expect(pointsBetween(start, end, 0.5)).toEqual([
      { x: 0, y: 60, value: null },
    ])
  })

  // Exactly there: taken from itself to itself, 100.3 would come out as
  // 100.29999999999998 at 0.3, and 0.1 as 0.09999999999999999.
  it('puts a point past the end of from at its place in to, all along', () => {
    const added: Point[] = [...to, { x: 100.3, y: 0.1 }]

    for (const t of [0, 0.3, 1]) {
      expect(pointsBetween(from, added, t)[2]).toEqual({ x: 100.3, y: 0.1 })
    }
  })

  it('puts a point that from has none for at its place in to, all along', () => {
    const end: Point[] = [{ x: 0.1, y: 100.3 }, to[1]]

    for (const t of [0, 0.3, 1]) {
      expect(pointsBetween([null, from[1]], end, t)[0]).toEqual({
        x: 0.1,
        y: 100.3,
      })
    }
  })

  it('has no point where to has none, from the start', () => {
    for (const t of [0, 0.5, 1]) {
      expect(pointsBetween(from, [null, to[1]], t)[0]).toBeNull()
    }
  })

  it('has a point for each of to, past the end of from or short of it', () => {
    expect(pointsBetween(from, [to[0]], 0.5)).toEqual([{ x: 5, y: 50 }])
    expect(pointsBetween([], to, 0.5)).toEqual(to)
    expect(pointsBetween(from, [], 0.5)).toEqual([])
  })

  it('takes each point on past to as t goes past 1', () => {
    expect(pointsBetween(from, to, 1.5)).toEqual([
      { x: 15, y: -50 },
      { x: 65, y: 80 },
    ])
  })

  it('takes each point back past from as t goes below 0', () => {
    expect(pointsBetween(from, to, -0.5)).toEqual([
      { x: -5, y: 150 },
      { x: 45, y: 0 },
    ])
  })

  it('leaves from and to as they are', () => {
    const start = [{ x: 0, y: 40, base: 100 }]
    const end = [{ x: 20, y: 80, base: 60 }]

    pointsBetween(start, end, 0.5)

    expect(start).toEqual([{ x: 0, y: 40, base: 100 }])
    expect(end).toEqual([{ x: 20, y: 80, base: 60 }])
  })
})
