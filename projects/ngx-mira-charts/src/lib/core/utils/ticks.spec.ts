import type { Extent } from './scale'
import {
  type LinearTicks,
  type ValueAxis,
  exactTicks,
  givenEnds,
  linearTicks,
  ticksWithin,
  valueTicks,
  zeroAlignedTicks,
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

// An axis of values that takes in zero, and is given no ends, with about 5
// ticks, unless it's told otherwise.
function valueAxis(
  extent: Extent | null,
  asked: Partial<Omit<ValueAxis, 'extent'>> = {},
): ValueAxis {
  return { extent, count: 5, includeZero: true, ...asked }
}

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

describe('zeroAlignedTicks', () => {
  // A home's balance with the grid in kWh, below zero in winter, and the
  // price of a kWh in €.
  const balance: Extent = [-150, 300]
  const price: Extent = [0, 0.31]

  // The ticks of two axes that take in zero, and are given no ends.
  function aligned(
    left: Extent | null,
    right: Extent | null,
    leftCount: number,
    rightCount: number,
  ): ReturnType<typeof zeroAlignedTicks> {
    return zeroAlignedTicks(
      valueAxis(left, { count: leftCount }),
      valueAxis(right, { count: rightCount }),
    )
  }

  // Zero is at the bottom of both, at the top of both, and two fifths up
  // both: 2 steps of 5, and 4 of 10.
  it("keeps each side's own ticks where they put zero at the same height", () => {
    expect(aligned([0, 410], price, 5, 5)).toEqual({
      left: { domain: [0, 500], ticks: [0, 100, 200, 300, 400, 500] },
      right: {
        domain: [0, 0.35],
        ticks: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35],
      },
    })
    expect(aligned([-410, 0], [-0.31, 0], 5, 5)).toEqual({
      left: { domain: [-500, 0], ticks: [-500, -400, -300, -200, -100, 0] },
      right: {
        domain: [-0.35, 0],
        ticks: [-0.35, -0.3, -0.25, -0.2, -0.15, -0.1, -0.05, 0],
      },
    })
    expect(aligned(balance, [-0.4, 0.6], 5, 10)).toEqual({
      left: { domain: [-200, 300], ticks: [-200, -100, 0, 100, 200, 300] },
      right: {
        domain: [-0.4, 0.6],
        ticks: [-0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6],
      },
    })
  })

  // On their own, zero is 2 steps of 5 up the balance's ticks, [-200, 300],
  // and at the bottom of the price's, [0, 0.35].
  it('puts both sides on the same steps below zero and above it, each a round step of its own, where they do not', () => {
    expect(aligned(balance, price, 5, 5)).toEqual({
      left: {
        domain: [-200, 400],
        ticks: [-200, -100, 0, 100, 200, 300, 400],
      },
      right: {
        domain: [-0.2, 0.4],
        ticks: [-0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4],
      },
    })
  })

  // Four steps of 0.5 fit [-1, 1] on the left, but put the right on
  // [-1, 1] too, half of it empty.
  it('fills as much as it can of the side whose values fill less of the height', () => {
    expect(aligned([-1, 1], [0, 1], 5, 5)).toEqual({
      left: {
        domain: [-1, 2.5],
        ticks: [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5],
      },
      right: {
        domain: [-0.4, 1],
        ticks: [-0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1],
      },
    })
  })

  // Seven steps of 2, five below zero, put both sides on [-10, 4], where the
  // right is half empty, as the left is on [-10, 10].
  it('takes fewer steps on a tie', () => {
    expect(aligned([-10, 0], [-3, 4], 5, 5)).toEqual({
      left: { domain: [-10, 10], ticks: [-10, -5, 0, 5, 10] },
      right: { domain: [-4, 4], ticks: [-4, -2, 0, 2, 4] },
    })
  })

  // Two of the four steps below zero put the left on [-10, 10] and the
  // right on [-4, 4]: the right is as full.
  it('takes fewer steps below zero on a tie of as many steps', () => {
    expect(aligned([-5, 10], [-2, 3], 5, 5)).toEqual({
      left: { domain: [-5, 15], ticks: [-5, 0, 5, 10, 15] },
      right: { domain: [-2, 6], ticks: [-2, 0, 2, 4, 6] },
    })
  })

  // Three steps of 5, [-10, 5] on both sides, would leave less of the left
  // empty, and 4 to 7 steps leave more of it empty than 8 do. linearTicks
  // gives 4 to 7 steps for a count of 5.
  it('takes 4 to 8 steps in all for counts of 5', () => {
    const eightSteps: LinearTicks = {
      domain: [-10, 6],
      ticks: [-10, -8, -6, -4, -2, 0, 2, 4, 6],
    }

    expect(aligned([-10, 0], [-10, 5], 5, 5)).toEqual({
      left: eightSteps,
      right: eightSteps,
    })
  })

  it('takes about as many steps as the two counts ask for on average', () => {
    const fiveAndFive = aligned(balance, price, 5, 5)

    expect(aligned(balance, price, 2, 8)).toEqual(fiveAndFive)
    expect(aligned(balance, price, 8, 2)).toEqual(fiveAndFive)
    expect(aligned(balance, price, 2, 2)).toEqual({
      left: { domain: [-200, 400], ticks: [-200, 0, 200, 400] },
      right: { domain: [-0.2, 0.4], ticks: [-0.2, 0, 0.2, 0.4] },
    })
  })

  // 4 to 7 steps for 4.5: 4 to 8 for 5 would take 8, and 3 to 6 for 4, 3.
  it('takes as many steps as a fractional average asks for', () => {
    expect(aligned([-10, 0], [-10, 5], 4, 5)).toEqual({
      left: { domain: [-10, 10], ticks: [-10, -5, 0, 5, 10] },
      right: { domain: [-10, 10], ticks: [-10, -5, 0, 5, 10] },
    })
  })

  it('takes a count below one, or one that is not a finite number, as one', () => {
    const oneAndOne = aligned(balance, price, 1, 1)

    expect(oneAndOne).toEqual({
      left: { domain: [-500, 500], ticks: [-500, 0, 500] },
      right: { domain: [-0.5, 0.5], ticks: [-0.5, 0, 0.5] },
    })
    expect(aligned(balance, price, 0, -3)).toEqual(oneAndOne)
    expect(aligned(balance, price, -3, 0)).toEqual(oneAndOne)
    expect(aligned(balance, price, NaN, NaN)).toEqual(oneAndOne)
    expect(aligned(balance, price, Infinity, -Infinity)).toEqual(oneAndOne)
    // One and 9, 5 on average.
    expect(aligned(balance, price, NaN, 9)).toEqual(
      aligned(balance, price, 5, 5),
    )
  })

  // One step of 100 below zero holds -100, and not -102: that takes 200.
  it('takes the next round step for values over one by more than noise', () => {
    expect(aligned([-100, 300], price, 5, 5).left).toEqual({
      domain: [-100, 400],
      ticks: [-100, 0, 100, 200, 300, 400],
    })
    expect(aligned([-102, 300], price, 5, 5).left).toEqual({
      domain: [-200, 400],
      ticks: [-200, -100, 0, 100, 200, 300, 400],
    })
  })

  // 0.1 + 0.2 is 0.30000000000000004, which pokes out over 0.3 by as much.
  it('takes a round step that its values are over by noise only', () => {
    expect(aligned([-0.1, 0.3], [0, 0.1 + 0.2], 5, 5).right).toEqual({
      domain: [-0.1, 0.3],
      ticks: [-0.1, 0, 0.1, 0.2, 0.3],
    })
  })

  // Nothing to mark: no ticks, rather than made-up values next to the
  // other side's.
  it("gives a side without values no ticks, and zero at the other side's height, the longer of its sides of zero 1 long", () => {
    expect(aligned(balance, null, 5, 5)).toEqual({
      left: { domain: [-200, 300], ticks: [-200, -100, 0, 100, 200, 300] },
      right: { domain: [-2 / 3, 1], ticks: [] },
    })
    expect(aligned([-410, 0], null, 5, 5).right).toEqual({
      domain: [-1, 0],
      ticks: [],
    })
    expect(aligned(null, balance, 5, 5)).toEqual({
      left: { domain: [-2 / 3, 1], ticks: [] },
      right: { domain: [-200, 300], ticks: [-200, -100, 0, 100, 200, 300] },
    })
    expect(aligned(null, price, 5, 5)).toEqual({
      left: { domain: [0, 1], ticks: [] },
      right: {
        domain: [0, 0.35],
        ticks: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35],
      },
    })
  })

  // Zero is the one value it has to mark.
  it("marks zero alone on a side whose values are all zero, at the other side's height", () => {
    expect(aligned([0, 0], balance, 5, 5).left).toEqual({
      domain: [-2 / 3, 1],
      ticks: [0],
    })
    expect(aligned(price, [0, 0], 5, 5).right).toEqual({
      domain: [0, 1],
      ticks: [0],
    })
  })

  it('starts a side without values at 0, not -0, beside one with no values below zero', () => {
    const [bottom] = aligned(null, price, 5, 5).left.domain

    expect(Object.is(bottom, 0)).toBeTrue()
  })

  it('runs both sides from 0 to 1 with no values other than zero on either, zero alone marked on a side of zeros', () => {
    expect(aligned(null, null, 5, 2)).toEqual({
      left: { domain: [0, 1], ticks: [] },
      right: { domain: [0, 1], ticks: [] },
    })
    expect(aligned([0, 0], null, 5, 5)).toEqual({
      left: { domain: [0, 1], ticks: [0] },
      right: { domain: [0, 1], ticks: [] },
    })
    expect(aligned([0, 0], [0, 0], 5, 5)).toEqual({
      left: { domain: [0, 1], ticks: [0] },
      right: { domain: [0, 1], ticks: [0] },
    })
  })

  describe('with a side that can not move its zero', () => {
    const balanceOwn: LinearTicks = {
      domain: [-200, 300],
      ticks: [-200, -100, 0, 100, 200, 300],
    }
    const priceOwn: LinearTicks = {
      domain: [0, 0.35],
      ticks: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35],
    }

    // The right side's ticks over `values`, beside a left one that runs
    // between `min` and `max`.
    function beside(min: number, max: number, values: Extent): LinearTicks {
      return zeroAlignedTicks(
        valueAxis([0, 0], { min, max }),
        valueAxis(values),
      ).right
    }

    it('keeps the ends it is given, and puts the zero of the other side at the same height', () => {
      expect(
        zeroAlignedTicks(
          valueAxis(balance, { min: -500, max: 500 }),
          valueAxis(price),
        ),
      ).toEqual({
        left: { domain: [-500, 500], ticks: [-400, -200, 0, 200, 400] },
        right: { domain: [-0.4, 0.4], ticks: [-0.4, -0.2, 0, 0.2, 0.4] },
      })
      // A fifth of the way up.
      expect(
        zeroAlignedTicks(
          valueAxis(balance),
          valueAxis(price, { min: -0.2, max: 0.8 }),
        ),
      ).toEqual({
        left: {
          domain: [-150, 600],
          ticks: [-100, 0, 100, 200, 300, 400, 500, 600],
        },
        right: { domain: [-0.2, 0.8], ticks: [-0.2, 0, 0.2, 0.4, 0.6, 0.8] },
      })
    })

    it('puts the zero of the other side where one end given and its own values put it', () => {
      expect(
        zeroAlignedTicks(valueAxis(balance, { min: -150 }), valueAxis(price)),
      ).toEqual({
        left: { domain: [-150, 300], ticks: [-100, 0, 100, 200, 300] },
        right: {
          domain: [-0.2, 0.4],
          ticks: [-0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4],
        },
      })
      // 200 below zero for 450 above.
      expect(
        zeroAlignedTicks(valueAxis(balance, { max: 450 }), valueAxis(price)),
      ).toEqual({
        left: {
          domain: [-200, 450],
          ticks: [-200, -100, 0, 100, 200, 300, 400],
        },
        right: {
          domain: [-0.177777777778, 0.4],
          ticks: [-0.1, 0, 0.1, 0.2, 0.3, 0.4],
        },
      })
    })

    it("takes about as many ticks as the other side's own count asks for", () => {
      const held = valueAxis(balance, {
        count: 10,
        min: -500,
        max: 500,
      })
      const two: LinearTicks = { domain: [-0.5, 0.5], ticks: [-0.5, 0, 0.5] }

      expect(
        zeroAlignedTicks(held, valueAxis(price, { count: 2 })).right,
      ).toEqual(two)
      expect(
        zeroAlignedTicks(valueAxis(price, { count: 2 }), held).left,
      ).toEqual(two)
    })

    it('takes the ticks it would by itself where the other zero is at the bottom, or at the top, as its own', () => {
      expect(beside(0, 100, price)).toEqual(priceOwn)
      expect(beside(-100, 0, [-410, 0])).toEqual({
        domain: [-500, 0],
        ticks: [-500, -400, -300, -200, -100, 0],
      })
    })

    // Zero two thirds up: 70 below it for 35 above.
    it('rounds out the longer side of zero, below it too', () => {
      expect(beside(-400, 200, [-10, 35])).toEqual({
        domain: [-80, 40],
        ticks: [-80, -60, -40, -20, 0, 20, 40],
      })
    })

    // Rounded out to a step of 20, 5 below zero would take 380 above it, where
    // a step of 100 would take it further, and so on.
    it('leaves the shorter side of zero as short as the other side has it', () => {
      expect(beside(-50, 950, [-5, 30])).toEqual({
        domain: [-5.26315789474, 100],
        ticks: [0, 20, 40, 60, 80, 100],
      })
    })

    // 5 ticks or so would be 200 apart from -800 to 160, and 10 apart from
    // -5.6 to 50: none but zero's where the first values are, nor beside -5.
    it('takes ticks closer together where values on a side of zero would have none beside them', () => {
      expect(beside(-500, 100, [0, 127])).toEqual({
        domain: [-700, 140],
        ticks: [-700, -600, -500, -400, -300, -200, -100, 0, 100],
      })
      expect(beside(-100, 900, [-5, 30])).toEqual({
        domain: [-5, 45],
        ticks: [-5, 0, 5, 10, 15, 20, 25, 30, 35, 40, 45],
      })
    })

    // 0.3 times the 83.3 times it takes is 25.000000000000004, and 1.4 to 0.7
    // as 0.4 to 0.19999999999999998.
    it('takes no noise of floating point for a value past a tick, or short of one', () => {
      expect(beside(-0.1, 0.3, [0, 25])).toEqual({
        domain: [-8.33333333333, 25],
        ticks: [-5, 0, 5, 10, 15, 20, 25],
      })
      expect(beside(-0.7, 1.4, [0, 0.4])).toEqual({
        domain: [-0.2, 0.4],
        ticks: [-0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4],
      })
      expect(beside(-1.4, 0.7, [-0.4, 0])).toEqual({
        domain: [-0.4, 0.2],
        ticks: [-0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2],
      })
    })

    it('keeps the own ticks of values on a side of zero where it has no room', () => {
      expect(beside(0, 100, balance)).toEqual(balanceOwn)
      expect(beside(-100, 0, price)).toEqual(priceOwn)
    })

    // 5 apart, they'd have one at -5, or at 5, where there's nothing to mark.
    it('takes no closer ticks for a side of zero without values', () => {
      expect(beside(-100, 900, [0, 45])).toEqual({
        domain: [-5.55555555556, 50],
        ticks: [0, 10, 20, 30, 40, 50],
      })
      expect(beside(-900, 100, [-45, 0])).toEqual({
        domain: [-50, 5.55555555556],
        ticks: [-50, -40, -30, -20, -10, 0],
      })
    })

    // A twentieth of the height is left above zero: bars are short there, but
    // grow from the line the other side's do.
    it('puts zero there however little room that leaves its values', () => {
      expect(beside(-950, 50, price)).toEqual({
        domain: [-6, 0.315789473684],
        ticks: [-6, -5, -4, -3, -2, -1, 0],
      })
    })

    it('keeps the own ticks of each side where neither can move its zero', () => {
      expect(
        zeroAlignedTicks(
          valueAxis(balance, { min: -500, max: 500 }),
          valueAxis(price, { min: 0 }),
        ),
      ).toEqual({
        left: { domain: [-500, 500], ticks: [-400, -200, 0, 200, 400] },
        right: priceOwn,
      })
    })

    it('keeps the own ticks of each side where one leaves zero out, with none on it', () => {
      const room = valueAxis([19.3, 23.4], { includeZero: false })
      const roomOwn: LinearTicks = {
        domain: [19, 24],
        ticks: [19, 20, 21, 22, 23, 24],
      }

      expect(zeroAlignedTicks(room, valueAxis(balance))).toEqual({
        left: roomOwn,
        right: balanceOwn,
      })
      expect(zeroAlignedTicks(valueAxis(balance), room)).toEqual({
        left: balanceOwn,
        right: roomOwn,
      })
    })

    it('moves the zeros of both where the values of a side that leaves zero out reach it themselves', () => {
      expect(
        zeroAlignedTicks(
          valueAxis(balance, { includeZero: false }),
          valueAxis(price, { includeZero: false }),
        ),
      ).toEqual(aligned(balance, price, 5, 5))
    })

    it("puts the zero of a side without values at a given side's, or at its bottom beside one without zero", () => {
      expect(
        zeroAlignedTicks(
          valueAxis(null),
          valueAxis(balance, { min: -100, max: 300 }),
        ).left,
      ).toEqual({ domain: [-1 / 3, 1], ticks: [] })
      expect(
        zeroAlignedTicks(
          valueAxis([20, 22], { min: 18, max: 24 }),
          valueAxis(null),
        ).right,
      ).toEqual({ domain: [0, 1], ticks: [] })
    })

    it('keeps an end given at zero on a side of zeros, whatever the height of the other zero', () => {
      expect(
        zeroAlignedTicks(valueAxis([0, 0], { min: 0 }), valueAxis(balance))
          .left,
      ).toEqual({ domain: [0, 1], ticks: [0] })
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
