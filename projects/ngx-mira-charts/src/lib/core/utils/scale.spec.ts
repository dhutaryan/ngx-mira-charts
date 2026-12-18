import {
  categoryScale,
  linearScale,
  nearestIndex,
  numberScale,
  placeWithin,
  sameScale,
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

  // 0.1 * 3 is 0.30000000000000004.
  it('has a tick at a value past an end by the noise of floating point', () => {
    const tenths = numberScale(
      [0, 0.3],
      [0, 300],
      [0, 1, 2, 3, 4].map((step) => step * 0.1),
    )

    expect(tenths.ticks.length).toBe(4)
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

describe('placeWithin', () => {
  // As a y scale has it: the domain's lower end at the bottom of the plot.
  const scale = numberScale([10, 18], [64, 0], [])

  it('places a value where the scale does', () => {
    expect(placeWithin(scale, 10)).toBe(64)
    expect(placeWithin(scale, 14)).toBe(32)
    expect(placeWithin(scale, 18)).toBe(0)
  })

  it('places a value past an end at that end', () => {
    expect(placeWithin(scale, 6)).toBe(64)
    expect(placeWithin(scale, 100)).toBe(0)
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

describe('categoryScale with ticks at some data', () => {
  it('has a tick at each of the data it is given alone', () => {
    const scale = categoryScale(7, [0, 70], 'bands', [0, 3, 6])

    expect(scale.ticks.map(({ value }) => value)).toEqual([0, 3, 6])
    expect(scale.ticks.map(({ offset }) => offset)).toEqual([5, 35, 65])
  })

  it('places every datum all the same', () => {
    expect(categoryScale(7, [0, 70], 'bands', [0, 3, 6])(1)).toBe(15)
  })
})

describe('sameScale', () => {
  it('finds two scales worked out alike the same', () => {
    expect(
      sameScale(
        numberScale([0, 10], [0, 100], [0, 5, 10]),
        numberScale([0, 10], [0, 100], [0, 5, 10]),
      ),
    ).toBeTrue()
    expect(
      sameScale(
        categoryScale(7, [0, 70], 'bands', [0, 3, 6]),
        categoryScale(7, [0, 70], 'bands', [0, 3, 6]),
      ),
    ).toBeTrue()
  })

  it('tells scales of another type, domain or range apart', () => {
    const scale = numberScale([0, 6], [0, 60], [0, 3, 6])

    expect(
      sameScale(scale, categoryScale(7, [0, 60], 'points', [0, 3, 6])),
    ).toBeFalse()
    expect(
      sameScale(scale, numberScale([0, 7], [0, 60], [0, 3, 6])),
    ).toBeFalse()
    expect(
      sameScale(scale, numberScale([0, 6], [0, 70], [0, 3, 6])),
    ).toBeFalse()
    expect(
      sameScale(scale, numberScale([0, 6], [10, 60], [0, 3, 6])),
    ).toBeFalse()
  })

  it('tells scales without ticks over other ranges apart', () => {
    expect(
      sameScale(
        numberScale([0, 1], [0, 60], []),
        numberScale([0, 1], [0, 70], []),
      ),
    ).toBeFalse()
  })

  it('tells scales that place values alike over other domains apart', () => {
    // Each puts 0 at 0 and 10 at 100.
    expect(
      sameScale(
        numberScale([0, 10], [0, 100], [0, 10]),
        numberScale([0, 20], [0, 200], [0, 10]),
      ),
    ).toBeFalse()
  })

  it('tells scales with other ticks apart', () => {
    const scale = numberScale([0, 6], [0, 60], [0, 3, 6])

    expect(
      sameScale(scale, numberScale([0, 6], [0, 60], [0, 2, 4, 6])),
    ).toBeFalse()
    expect(sameScale(scale, numberScale([0, 6], [0, 60], [0, 6]))).toBeFalse()
    expect(
      sameScale(
        categoryScale(7, [0, 70], 'bands', [0, 3, 6]),
        categoryScale(7, [0, 70], 'bands', [0, 2, 4, 6]),
      ),
    ).toBeFalse()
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
