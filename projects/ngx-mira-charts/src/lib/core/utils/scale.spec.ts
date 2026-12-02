import {
  type LinearTicks,
  bandPositions,
  linearScale,
  linearTicks,
  nearestIndex,
  pointPositions,
} from './scale'

describe('linearScale', () => {
  const scale = linearScale([10, 20], [100, 0])

  it('maps the ends of the domain onto the ends of the range', () => {
    expect(scale(10)).toBe(100)
    expect(scale(20)).toBe(0)
  })

  it('maps a value between them in a straight line', () => {
    expect(scale(15)).toBe(50)
    expect(scale(12.5)).toBe(75)
  })

  it('maps every value onto one point for a domain of a single value', () => {
    const flat = linearScale([5, 5], [100, 0])

    expect(Number.isFinite(flat(5))).toBeTrue()
    expect(flat(7)).toBe(flat(5))
  })
})

// The domains and the ticks are what d3-scale gives for the same domain and
// count: scaleLinear().domain(domain).nice(count).ticks(count). A domain of a
// single value, a count below one and a domain that is not finite are
// linearTicks' own: d3 answers those otherwise.
describe('linearTicks', () => {
  it('puts the ticks 1, 2 or 5 times a power of ten apart', () => {
    expect(linearTicks([0, 5], 5).ticks).toEqual([0, 1, 2, 3, 4, 5])
    expect(linearTicks([0, 10], 5).ticks).toEqual([0, 2, 4, 6, 8, 10])
    expect(linearTicks([0, 20], 5).ticks).toEqual([0, 5, 10, 15, 20])
    expect(linearTicks([0, 40], 5).ticks).toEqual([0, 10, 20, 30, 40])
  })

  // The step goes from 1 to 2, from 2 to 5 and from 5 to 10 where the domain
  // over the count passes √2, √10 and √50 times a power of ten: 1.41 or
  // 0.141, 3.16, 7.07 or 0.707. Each pair is just under one, then just over.
  it('moves the step up where d3 does', () => {
    // 1.4 and 0.15
    expect(linearTicks([0, 7], 5).ticks).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(linearTicks([0, 0.3], 2).ticks).toEqual([0, 0.2, 0.4])
    // 3 and 3.5
    expect(linearTicks([0, 6], 2).ticks).toEqual([0, 2, 4, 6])
    expect(linearTicks([-5, 2], 2).ticks).toEqual([-5, 0, 5])
    // 7 and 0.71
    expect(linearTicks([0, 35], 5).ticks).toEqual([
      0, 5, 10, 15, 20, 25, 30, 35,
    ])
    expect(linearTicks([-3, 2], 7).ticks).toEqual([-3, -2, -1, 0, 1, 2])
  })

  it('rounds the domain out to a tick at each end', () => {
    expect(linearTicks([0, 87], 5)).toEqual({
      domain: [0, 100],
      ticks: [0, 20, 40, 60, 80, 100],
    })
    expect(linearTicks([-35, 87], 5)).toEqual({
      domain: [-40, 100],
      ticks: [-40, -20, 0, 20, 40, 60, 80, 100],
    })
  })

  it('rounds the domain out again while that changes the step', () => {
    // A step of 5 rounds [0, 13] out to [0, 15], where the step is 10.
    expect(linearTicks([0, 13], 2)).toEqual({
      domain: [0, 20],
      ticks: [0, 10, 20],
    })
    // Steps of 50, 100, then 200: [-150, 50], then [-200, 100].
    expect(linearTicks([-140, 1], 2)).toEqual({
      domain: [-200, 200],
      ticks: [-200, 0, 200],
    })
  })

  it('stops rounding the domain out once the step stays the same', () => {
    // 0.14 * 50 is 7.000000000000001: one more round by 0.02 would round
    // [0, 0.14] out to [0, 0.16].
    expect(linearTicks([0, 0.13], 5)).toEqual({
      domain: [0, 0.14],
      ticks: [0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.14],
    })
  })

  it('gives decimal ends and ticks exactly: 0.3, not 0.30000000000000004', () => {
    expect(linearTicks([0, 1], 10).ticks).toEqual([
      0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1,
    ])
    expect(linearTicks([-0.27, 0.27], 6)).toEqual({
      domain: [-0.3, 0.3],
      ticks: [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3],
    })
    expect(linearTicks([-0.37, 0.12], 5)).toEqual({
      domain: [-0.4, 0.2],
      ticks: [-0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2],
    })
  })

  it('widens a domain of a single value to that value plus one', () => {
    expect(linearTicks([0, 0], 5)).toEqual({
      domain: [0, 1],
      ticks: [0, 0.2, 0.4, 0.6, 0.8, 1],
    })
  })

  it('takes a count below one, or one that is not a number, as one', () => {
    const one: LinearTicks = { domain: [0, 10], ticks: [0, 10] }

    expect(linearTicks([0, 10], 0)).toEqual(one)
    expect(linearTicks([0, 10], -3)).toEqual(one)
    expect(linearTicks([0, 10], NaN)).toEqual(one)
  })

  it('gives a domain of [0, 1] and no ticks for a domain that is not finite', () => {
    const none: LinearTicks = { domain: [0, 1], ticks: [] }

    expect(linearTicks([NaN, 10], 5)).toEqual(none)
    expect(linearTicks([0, Infinity], 5)).toEqual(none)
  })
})

describe('pointPositions', () => {
  it('spreads the points from the start of the range to its end', () => {
    expect(pointPositions(3, [10, 30])).toEqual([10, 20, 30])
    expect(pointPositions(5, [0, 100])).toEqual([0, 25, 50, 75, 100])
  })

  it('puts a single point in the middle', () => {
    expect(pointPositions(1, [10, 30])).toEqual([20])
  })

  it('gives no points for no data', () => {
    expect(pointPositions(0, [10, 30])).toEqual([])
  })
})

describe('bandPositions', () => {
  it('splits the range into bands of one width, edge to edge', () => {
    expect(bandPositions(4, [10, 110])).toEqual({
      positions: [22.5, 47.5, 72.5, 97.5],
      bandwidth: 25,
    })
  })

  it('gives bands as wide over a range that runs backwards', () => {
    expect(bandPositions(2, [100, 0])).toEqual({
      positions: [75, 25],
      bandwidth: 50,
    })
  })

  it('gives no bands, and no width, for no data', () => {
    expect(bandPositions(0, [10, 110])).toEqual({ positions: [], bandwidth: 0 })
  })
})

describe('nearestIndex', () => {
  // Uneven on purpose, so an index worked out from the spacing can't pass.
  const positions = [3, 8, 15, 16, 40]

  it('finds the position nearest x', () => {
    expect(nearestIndex(positions, 6)).toBe(1)
    expect(nearestIndex(positions, 15.4)).toBe(2)
    expect(nearestIndex(positions, 15.6)).toBe(3)
    expect(nearestIndex(positions, 16)).toBe(3)
    expect(nearestIndex(positions, 29)).toBe(4)
  })

  it('takes the lower one on a tie', () => {
    expect(nearestIndex(positions, 5.5)).toBe(0)
    expect(nearestIndex(positions, 15.5)).toBe(2)
    expect(nearestIndex(positions, 28)).toBe(3)
  })

  it('takes the first of equal positions at x, as a plot 0 px wide has', () => {
    expect(nearestIndex([5, 5, 5], 5)).toBe(0)
  })

  it('takes the first one before the start, and the last one past the end', () => {
    expect(nearestIndex(positions, 0)).toBe(0)
    expect(nearestIndex(positions, 50)).toBe(4)
  })

  it('finds nothing among no positions', () => {
    expect(nearestIndex([], 5)).toBeNull()
  })
})
