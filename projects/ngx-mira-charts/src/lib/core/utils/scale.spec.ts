import {
  type LinearTicks,
  categoryScale,
  linearScale,
  linearTicks,
  nearestIndex,
  numberScale,
  ticksWithin,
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

  // -0.0006 * 5000 is -2.9999999999999996, which rounds up to -2.
  it('keeps the bottom tick where the domain over the step carries noise', () => {
    expect(linearTicks([-0.0006, 0.0006], 5)).toEqual({
      domain: [-0.0006, 0.0006],
      ticks: [-0.0006, -0.0004, -0.0002, 0, 0.0002, 0.0004, 0.0006],
    })
  })

  // Math.min(0, -0) is -0, so a value of -0, as Math.round(-0.2) gives, can
  // be the lowest; Intl.NumberFormat reads a tick of -0 as "-0".
  it('makes the tick at zero 0, not -0, from a lowest value of -0', () => {
    const [bottom] = linearTicks([-0, 2], 5).ticks

    expect(Object.is(bottom, 0)).toBeTrue()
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

// The ticks are what d3-array gives for the same domain and count:
// ticks(min, max, count). A count below one is ticksWithin's own, as it is
// linearTicks'.
describe('ticksWithin', () => {
  it('picks round values within the domain, and leaves its ends as they are', () => {
    expect(ticksWithin([0.3, 47.8], 5)).toEqual([10, 20, 30, 40])
  })

  it('puts a tick at an end that is round', () => {
    expect(ticksWithin([0, 5], 5)).toEqual([0, 1, 2, 3, 4, 5])
    // -0.0006 * 5000 is -2.9999999999999996, which rounds up to -2.
    expect(ticksWithin([-0.0006, 0.0006], 5)).toEqual([
      -0.0006, -0.0004, -0.0002, 0, 0.0002, 0.0004, 0.0006,
    ])
  })

  it('gives decimal ticks exactly: 0.15, not 0.15000000000000002', () => {
    expect(ticksWithin([0.1, 0.35], 5)).toEqual([
      0.1, 0.15, 0.2, 0.25, 0.3, 0.35,
    ])
  })

  it('makes the tick at zero 0, not -0', () => {
    const ticks = ticksWithin([-0.3, 4.2], 5)

    expect(ticks).toEqual([0, 1, 2, 3, 4])
    expect(Object.is(ticks[0], 0)).toBeTrue()
  })

  // So a time axis needs ticks of its own: ms round to ms, not to hours.
  it('keeps to round numbers of its values, whatever they stand for', () => {
    const day = Date.UTC(2026, 0, 15)

    // 01:20, 06:53:20, 12:26:40 and 18:00 on the day.
    expect(ticksWithin([day, day + 23 * 3_600_000], 5)).toEqual([
      1_768_440_000_000, 1_768_460_000_000, 1_768_480_000_000,
      1_768_500_000_000,
    ])
  })

  it('takes ticks twice as close, rather than none, for fewer than 2', () => {
    // Steps of 1 have no value between 1.1 and 1.9; steps of 0.5 have one.
    expect(ticksWithin([1.1, 1.9], 1)).toEqual([1.5])
  })

  it('puts a single tick at a domain of a single value', () => {
    expect(ticksWithin([3, 3], 5)).toEqual([3])
  })

  it('takes a count below one, or one that is not a number, as one', () => {
    expect(ticksWithin([0, 10], 0)).toEqual([0, 10])
    expect(ticksWithin([0, 10], -3)).toEqual([0, 10])
    expect(ticksWithin([0, 10], NaN)).toEqual([0, 10])
    // As one, then as two, as for any count under 2.
    expect(ticksWithin([1.1, 1.9], 0)).toEqual([1.5])
    expect(ticksWithin([1.1, 1.9], -3)).toEqual([1.5])
    expect(ticksWithin([1.1, 1.9], NaN)).toEqual([1.5])
  })

  it('gives no ticks for a domain that is not finite', () => {
    expect(ticksWithin([NaN, 10], 5)).toEqual([])
    expect(ticksWithin([0, Infinity], 5)).toEqual([])
    expect(ticksWithin([Infinity, Infinity], 5)).toEqual([])
  })
})

describe('numberScale', () => {
  // As a y scale has it: the domain's lower end at the bottom of the plot.
  const scale = numberScale([10, 18], [64, 0], [6, 10, 14, 18, 22])

  it('maps the domain onto the range in a straight line', () => {
    expect(scale(10)).toBe(64)
    expect(scale(14)).toBe(32)
    expect(scale(18)).toBe(0)
  })

  it('maps a place back onto its value', () => {
    expect(scale.invert(64)).toBe(10)
    expect(scale.invert(16)).toBe(16)
    expect(scale.invert(0)).toBe(18)
  })

  it('tells its type and its domain', () => {
    expect(scale.type).toBe('number')
    expect(scale.domain).toEqual([10, 18])
  })

  it('has a tick at each value within the domain, its ends included', () => {
    expect(scale.ticks).toEqual([
      { value: 10, offset: 64 },
      { value: 14, offset: 32 },
      { value: 18, offset: 0 },
    ])
  })

  it('has a tick once at a value given twice', () => {
    const twice = numberScale([0, 10], [0, 100], [0, 5, 5, 10])

    expect(twice.ticks.map(({ value }) => value)).toEqual([0, 5, 10])
  })

  it('maps a domain of a single value onto the middle of the range, and back', () => {
    const single = numberScale([7, 7], [0, 200], [7])

    expect(single(7)).toBe(100)
    expect(single(8)).toBe(100)
    expect(single.invert(30)).toBe(7)
    expect(single.ticks).toEqual([{ value: 7, offset: 100 }])
  })
})

describe('categoryScale', () => {
  describe('of points', () => {
    const scale = categoryScale(5, [10, 410], 'points')

    it('spreads the data by index, from the start of the range to its end', () => {
      expect(scale(0)).toBe(10)
      expect(scale(1)).toBe(110)
      expect(scale(4)).toBe(410)
    })

    it('has a tick at each datum, its value the index', () => {
      expect(scale.ticks).toEqual([
        { value: 0, offset: 10 },
        { value: 1, offset: 110 },
        { value: 2, offset: 210 },
        { value: 3, offset: 310 },
        { value: 4, offset: 410 },
      ])
    })

    it('maps a place back onto an index, with a fraction between two', () => {
      expect(scale.invert(110)).toBe(1)
      expect(scale.invert(160)).toBe(1.5)
    })

    it('tells its type, and its first and last index as its domain', () => {
      expect(scale.type).toBe('category')
      expect(scale.domain).toEqual([0, 4])
    })

    it('puts a single datum in the middle', () => {
      const single = categoryScale(1, [10, 410], 'points')

      expect(single(0)).toBe(210)
      expect(single.domain).toEqual([0, 0])
      expect(single.invert(300)).toBe(0)
    })

    it('has no ticks, and a domain of [0, 0], for no data', () => {
      const none = categoryScale(0, [10, 410], 'points')

      expect(none.ticks).toEqual([])
      expect(none.domain).toEqual([0, 0])
    })
  })

  describe('of bands', () => {
    const scale = categoryScale(4, [10, 410], 'bands')

    it('puts each datum in the middle of its band, the bands edge to edge', () => {
      expect(scale(0)).toBe(60)
      expect(scale(3)).toBe(360)
      expect(scale.ticks.map((tick) => tick.offset)).toEqual([
        60, 160, 260, 360,
      ])
    })

    it('runs from half an index before the first datum to half past the last', () => {
      expect(scale.domain).toEqual([-0.5, 3.5])
      expect(scale.invert(10)).toBe(-0.5)
      expect(scale.invert(410)).toBe(3.5)
    })

    it('maps a place in a band back onto an index that rounds to its datum', () => {
      expect(Math.round(scale.invert(111))).toBe(1)
      expect(Math.round(scale.invert(209))).toBe(1)
    })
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

  it('takes the first one on a tie', () => {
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

  it('finds the nearest among positions in any order, the first one on a tie', () => {
    expect(nearestIndex([40, 3, 16, 8], 7)).toBe(3)
    expect(nearestIndex([30, 10, 20], 25)).toBe(0)
  })

  it('passes over null positions', () => {
    expect(nearestIndex([3, null, 15], 8)).toBe(0)
    expect(nearestIndex([null, 8, null], 100)).toBe(1)
  })

  it('finds nothing among no positions, or null ones only', () => {
    expect(nearestIndex([], 5)).toBeNull()
    expect(nearestIndex([null, null], 5)).toBeNull()
  })
})
