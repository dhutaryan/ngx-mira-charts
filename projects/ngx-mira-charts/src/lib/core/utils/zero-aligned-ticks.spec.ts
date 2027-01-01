import { valueAxis } from '../../../spec-helpers/value-axis'
import type { Extent } from './extent'
import type { LinearTicks } from './ticks'
import { zeroAlignedTicks } from './zero-aligned-ticks'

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

  // An eighth of the left is empty, and a sixth of the right: any other way to
  // part 4 to 8 steps leaves more of one of them empty.
  it('takes all of its steps but one below zero where that fills both sides the most', () => {
    expect(aligned([-100, 5], [-8, 2], 5, 5)).toEqual({
      left: { domain: [-100, 20], ticks: [-100, -80, -60, -40, -20, 0, 20] },
      right: { domain: [-10, 2], ticks: [-10, -8, -6, -4, -2, 0, 2] },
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

    it('allows a step on each side of zero for a count of one when the other axis is fixed', () => {
      expect(
        zeroAlignedTicks(
          valueAxis([-35, 87], { count: 1 }),
          valueAxis([5, 50], { min: -100, max: 100 }),
        ),
      ).toEqual({
        left: { domain: [-100, 100], ticks: [-100, 0, 100] },
        right: { domain: [-100, 100], ticks: [-100, -50, 0, 50, 100] },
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
