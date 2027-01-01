import { valueAxis } from '../../../spec-helpers/value-axis'
import {
  type LinearTicks,
  exactTicks,
  givenEnds,
  linearTicks,
  ticksWithin,
  valueTicks,
} from './ticks'

describe('givenEnds', () => {
  it('takes each end as it is given, zero as any other', () => {
    expect(givenEnds(0, 60)).toEqual({ min: 0, max: 60 })
    expect(givenEnds(18, undefined)).toEqual({ min: 18, max: undefined })
    expect(givenEnds(undefined, 0)).toEqual({ min: undefined, max: 0 })
  })

  it('takes the lower one as the min, whichever way round they come', () => {
    expect(givenEnds(60, 0)).toEqual({ min: 0, max: 60 })
  })

  it('counts the same value for both as no range', () => {
    expect(givenEnds(5, 5)).toEqual({})
  })
})

// The domains and the ticks are what d3-scale gives for the same domain and
// count: scaleLinear().domain(domain).nice(count).ticks(count). A domain of a
// single value, a count below one, a domain that is not finite and the ends
// an axis is given are linearTicks' own: d3 answers the first three otherwise,
// and rounds both ends out or neither.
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

  // [19.8, 24.2] and [-44, -36], rounded out.
  it('puts values that are all the same in the middle, with a tenth of the value to either side', () => {
    expect(linearTicks([22, 22], 5)).toEqual({
      domain: [19, 25],
      ticks: [19, 20, 21, 22, 23, 24, 25],
    })
    expect(linearTicks([-40, -40], 5)).toEqual({
      domain: [-44, -36],
      ticks: [-44, -42, -40, -38, -36],
    })
  })

  it('puts zeros alone in the middle, with 1 to either side', () => {
    expect(linearTicks([0, 0], 5)).toEqual({
      domain: [-1, 1],
      ticks: [-1, -0.5, 0, 0.5, 1],
    })
  })

  it('takes a count below one, or one that is not a finite number, as one', () => {
    const one: LinearTicks = { domain: [0, 10], ticks: [0, 10] }

    expect(linearTicks([0, 10], 0)).toEqual(one)
    expect(linearTicks([0, 10], -3)).toEqual(one)
    expect(linearTicks([0, 10], NaN)).toEqual(one)
    expect(linearTicks([0, 10], Infinity)).toEqual(one)
  })

  it('allows a step on each side of zero even when asked for only one', () => {
    for (const count of [1, 0, -3, NaN, Infinity]) {
      expect(linearTicks([-35, 87], count)).toEqual({
        domain: [-100, 100],
        ticks: [-100, 0, 100],
      })
    }
  })

  it('keeps a single step for negative values ending at zero', () => {
    expect(linearTicks([-87, 0], 1)).toEqual({
      domain: [-100, 0],
      ticks: [-100, 0],
    })
  })

  it('still takes one step when a given end leaves only one side of zero', () => {
    expect(linearTicks([-35, 87], 1, { min: 0 })).toEqual({
      domain: [0, 100],
      ticks: [0, 100],
    })
  })

  it('gives a domain of [0, 1] and no ticks for a domain that is not finite', () => {
    const none: LinearTicks = { domain: [0, 1], ticks: [] }

    expect(linearTicks([NaN, 10], 5)).toEqual(none)
    expect(linearTicks([0, Infinity], 5)).toEqual(none)
  })

  describe('with an end given', () => {
    it('keeps it exactly, and rounds the other one out to a tick', () => {
      expect(linearTicks([19.3, 23.4], 5, { min: 18 })).toEqual({
        domain: [18, 24],
        ticks: [18, 19, 20, 21, 22, 23, 24],
      })
      expect(linearTicks([-3.2, 9], 5, { max: 10 })).toEqual({
        domain: [-4, 10],
        ticks: [-4, -2, 0, 2, 4, 6, 8, 10],
      })
    })

    it('puts a tick at it only where it is round', () => {
      expect(linearTicks([4.2, 17.3], 5, { min: 3 })).toEqual({
        domain: [3, 18],
        ticks: [4, 6, 8, 10, 12, 14, 16, 18],
      })
      expect(linearTicks([-3.2, 9], 5, { max: 11 })).toEqual({
        domain: [-4, 11],
        ticks: [-4, -2, 0, 2, 4, 6, 8, 10],
      })
    })

    // On their own, the values take steps of 2, up to 26: from there, steps
    // of 5 would round the other end out to 30.
    it('takes one at zero as any other', () => {
      expect(linearTicks([12, 25], 5, { min: 0 })).toEqual({
        domain: [0, 25],
        ticks: [0, 5, 10, 15, 20, 25],
      })
      expect(linearTicks([-25, -12], 5, { max: 0 })).toEqual({
        domain: [-25, 0],
        ticks: [-25, -20, -15, -10, -5, 0],
      })
    })

    it('leaves out the values past it', () => {
      expect(linearTicks([0, 80], 5, { max: 60 })).toEqual({
        domain: [0, 60],
        ticks: [0, 10, 20, 30, 40, 50, 60],
      })
      expect(linearTicks([-30, 8], 5, { min: 0 })).toEqual({
        domain: [0, 8],
        ticks: [0, 2, 4, 6, 8],
      })
    })

    // A step of 5 rounds the top out to 15, where the step is 10.
    it('rounds the other end out again while that changes the step', () => {
      expect(linearTicks([0.5, 13], 2, { min: 0.5 })).toEqual({
        domain: [0.5, 20],
        ticks: [10, 20],
      })
    })

    it('reaches a tenth of it out from it where the values are all past it', () => {
      expect(linearTicks([0, 40], 5, { min: 50 })).toEqual({
        domain: [50, 55],
        ticks: [50, 51, 52, 53, 54, 55],
      })
      expect(linearTicks([0, 40], 5, { max: -5 })).toEqual({
        domain: [-5.5, -5],
        ticks: [-5.5, -5.4, -5.3, -5.2, -5.1, -5],
      })
    })
  })
})

describe('exactTicks', () => {
  it('runs from the lowest value to the highest, exactly, with round ticks within', () => {
    expect(exactTicks([3, 47], 5, {})).toEqual({
      domain: [3, 47],
      ticks: [10, 20, 30, 40],
    })
    expect(exactTicks([3, 47], 2, {}).ticks).toEqual([20, 40])
  })

  it('runs between the two ends it is given, whatever the values, and without any', () => {
    const given = { min: 0, max: 24 }
    const day: LinearTicks = { domain: [0, 24], ticks: [0, 5, 10, 15, 20] }

    expect(exactTicks([8, 13], 5, given)).toEqual(day)
    expect(exactTicks([-100, 100], 5, given)).toEqual(day)
    expect(exactTicks(null, 5, given)).toEqual(day)
  })

  it('runs from the one end it is given to the values at the other', () => {
    expect(exactTicks([8, 13], 5, { min: 0 }).domain).toEqual([0, 13])
    expect(exactTicks([-5, 13], 5, { max: 0 }).domain).toEqual([-5, 0])
    expect(exactTicks([8, 13], 5, { max: 24 }).domain).toEqual([8, 24])
  })

  it('has a tick at a single value', () => {
    expect(exactTicks([5, 5], 5, {})).toEqual({ domain: [5, 5], ticks: [5] })
  })

  // An axis of no length would put every value in its middle, those past the
  // end too.
  it('runs for 1 from an end it is given right at the last value there, with a tick at it', () => {
    expect(exactTicks([1, 5], 5, { min: 5 })).toEqual({
      domain: [5, 6],
      ticks: [5],
    })
    expect(exactTicks([1, 5], 5, { max: 1 })).toEqual({
      domain: [0, 1],
      ticks: [1],
    })
    expect(exactTicks([5, 5], 5, { min: 5 })).toEqual({
      domain: [5, 6],
      ticks: [5],
    })
  })

  it('has no ticks, for 1 from the end it is given, with every value past it, or none', () => {
    expect(exactTicks([8, 13], 5, { min: 20 })).toEqual({
      domain: [20, 21],
      ticks: [],
    })
    expect(exactTicks([8, 13], 5, { max: 0 })).toEqual({
      domain: [-1, 0],
      ticks: [],
    })
    expect(exactTicks(null, 5, { min: 20 })).toEqual({
      domain: [20, 21],
      ticks: [],
    })
  })

  it('has no ticks, over 0 to 1, without values or ends', () => {
    expect(exactTicks(null, 5, {})).toEqual({ domain: [0, 1], ticks: [] })
  })
})

describe('valueTicks', () => {
  it('fits the values, and zero, rounded out to round ticks', () => {
    expect(valueTicks(valueAxis([43, 87]))).toEqual({
      domain: [0, 100],
      ticks: [0, 20, 40, 60, 80, 100],
    })
    expect(valueTicks(valueAxis([-87, -43]))).toEqual({
      domain: [-100, 0],
      ticks: [-100, -80, -60, -40, -20, 0],
    })
    expect(valueTicks(valueAxis([43, 87], { count: 2 }))).toEqual({
      domain: [0, 100],
      ticks: [0, 50, 100],
    })
  })

  it('fits the values alone where it leaves zero out', () => {
    expect(valueTicks(valueAxis([19.3, 23.4], { includeZero: false }))).toEqual(
      {
        domain: [19, 24],
        ticks: [19, 20, 21, 22, 23, 24],
      },
    )
  })

  it('keeps both ends it is given exactly, whatever the values, with ticks at the round values within', () => {
    const given = { min: 0, max: 45 }
    const fixed: LinearTicks = { domain: [0, 45], ticks: [0, 10, 20, 30, 40] }

    expect(valueTicks(valueAxis([12, 20], given))).toEqual(fixed)
    expect(valueTicks(valueAxis([-10, 80], given))).toEqual(fixed)
  })

  // Steps of 1 have no value between 1.1 and 1.9; steps of 0.5 have one.
  it('finds a tick for a count of one where its two ends are close', () => {
    expect(
      valueTicks(valueAxis([0, 5], { count: 1, min: 1.1, max: 1.9 })),
    ).toEqual({ domain: [1.1, 1.9], ticks: [1.5] })
  })

  it('takes in zero at the end it is not given, unless it leaves zero out', () => {
    const given = { max: 25 }

    expect(valueTicks(valueAxis([19.3, 23.4], given))).toEqual({
      domain: [0, 25],
      ticks: [0, 5, 10, 15, 20, 25],
    })
    expect(
      valueTicks(valueAxis([19.3, 23.4], { ...given, includeZero: false })),
    ).toEqual({ domain: [19, 25], ticks: [19, 20, 21, 22, 23, 24, 25] })
  })

  it('marks zero alone for zeros, and from an end given there', () => {
    const fromZero: LinearTicks = { domain: [0, 1], ticks: [0] }

    expect(valueTicks(valueAxis([0, 0]))).toEqual(fromZero)
    expect(valueTicks(valueAxis([0, 0], { includeZero: false }))).toEqual(
      fromZero,
    )
    expect(valueTicks(valueAxis([0, 0], { min: 0 }))).toEqual(fromZero)
    expect(valueTicks(valueAxis([0, 0], { max: 0 }))).toEqual({
      domain: [-1, 0],
      ticks: [0],
    })
  })

  it('lays zeros out as any other value where an end is given elsewhere', () => {
    expect(valueTicks(valueAxis([0, 0], { max: 100 }))).toEqual({
      domain: [0, 100],
      ticks: [0, 20, 40, 60, 80, 100],
    })
    expect(valueTicks(valueAxis([0, 0], { min: 50 }))).toEqual({
      domain: [50, 55],
      ticks: [50, 51, 52, 53, 54, 55],
    })
  })

  // They're there, out of sight: not the same as zeros, or no values.
  it('runs on from an end given at zero where its values are all past it', () => {
    expect(valueTicks(valueAxis([0, 9], { max: 0 }))).toEqual({
      domain: [-1, 0],
      ticks: [-1, -0.8, -0.6, -0.4, -0.2, 0],
    })
  })

  describe('without values', () => {
    it('keeps its ticks between the two ends it is given', () => {
      const given = { min: 18, max: 24 }
      const fixed: LinearTicks = {
        domain: [18, 24],
        ticks: [18, 19, 20, 21, 22, 23, 24],
      }

      expect(valueTicks(valueAxis(null, given))).toEqual(fixed)
      expect(
        valueTicks(valueAxis(null, { ...given, includeZero: false })),
      ).toEqual(fixed)
    })

    it('keeps its ticks between zero and the one end it is given', () => {
      expect(valueTicks(valueAxis(null, { max: 100 }))).toEqual({
        domain: [0, 100],
        ticks: [0, 20, 40, 60, 80, 100],
      })
      expect(valueTicks(valueAxis(null, { min: -50 }))).toEqual({
        domain: [-50, 0],
        ticks: [-50, -40, -30, -20, -10, 0],
      })
    })

    // Nothing tells how far it runs: made-up values would read as the app's.
    it('has no ticks where the one end it is given is all it has', () => {
      expect(valueTicks(valueAxis(null, { min: 50 }))).toEqual({
        domain: [50, 55],
        ticks: [],
      })
      expect(
        valueTicks(valueAxis(null, { max: 50, includeZero: false })),
      ).toEqual({ domain: [45, 50], ticks: [] })
    })

    it('has no ticks, over 0 to 1, with no ends', () => {
      const none: LinearTicks = { domain: [0, 1], ticks: [] }

      expect(valueTicks(valueAxis(null))).toEqual(none)
      expect(valueTicks(valueAxis(null, { includeZero: false }))).toEqual(none)
    })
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

  it('takes a count below one, or one that is not a finite number, as one', () => {
    expect(ticksWithin([0, 10], 0)).toEqual([0, 10])
    expect(ticksWithin([0, 10], -3)).toEqual([0, 10])
    expect(ticksWithin([0, 10], NaN)).toEqual([0, 10])
    expect(ticksWithin([0, 10], Infinity)).toEqual([0, 10])
    // As one, then as two, as for any count under 2.
    expect(ticksWithin([1.1, 1.9], 0)).toEqual([1.5])
    expect(ticksWithin([1.1, 1.9], -3)).toEqual([1.5])
    expect(ticksWithin([1.1, 1.9], NaN)).toEqual([1.5])
    expect(ticksWithin([1.1, 1.9], Infinity)).toEqual([1.5])
  })

  it('gives no ticks for a domain that is not finite', () => {
    expect(ticksWithin([NaN, 10], 5)).toEqual([])
    expect(ticksWithin([0, Infinity], 5)).toEqual([])
    expect(ticksWithin([Infinity, Infinity], 5)).toEqual([])
  })
})
