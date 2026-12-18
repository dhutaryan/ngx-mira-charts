import {
  type PlacedLabel,
  fittingCount,
  keptIndexes,
  labelsFit,
} from './label-fit'

// `count` labels of `size`, `apart` px from one middle to the next.
function evenly(count: number, apart: number, size: number): PlacedLabel[] {
  return Array.from({ length: count }, (_, index) => ({
    offset: index * apart,
    size,
  }))
}

describe('labelsFit', () => {
  it('finds no labels, and a single one, fitting', () => {
    expect(labelsFit([], 6)).toBeTrue()
    expect(labelsFit([{ offset: 0, size: 100 }], 6)).toBeTrue()
  })

  it('leaves the gap between neighbours, each label centered on its place', () => {
    // Half of each, 5 and 5, and the gap of 10: 20 from middle to middle.
    const at = (offset: number): PlacedLabel[] => [
      { offset: 0, size: 10 },
      { offset, size: 10 },
    ]

    expect(labelsFit(at(20), 10)).toBeTrue()
    expect(labelsFit(at(19.5), 10)).toBeFalse()
  })

  it('takes the sizes of each pair of neighbours, not the widest', () => {
    // Two narrow labels close together, and a wide one far from them.
    const labels = [
      { offset: 0, size: 4 },
      { offset: 10, size: 4 },
      { offset: 100, size: 100 },
    ]

    expect(labelsFit(labels, 2)).toBeTrue()
  })

  it('checks every pair, the last one too', () => {
    const labels = [
      { offset: 0, size: 10 },
      { offset: 50, size: 10 },
      { offset: 55, size: 10 },
    ]

    expect(labelsFit(labels, 0)).toBeFalse()
  })

  it('passes over labels of no size, which show nothing, to the next that shows', () => {
    const between = (offset: number): PlacedLabel[] => [
      { offset: 0, size: 25 },
      { offset: 10, size: 0 },
      { offset, size: 25 },
    ]

    expect(labelsFit(between(20), 6)).toBeFalse()
    expect(labelsFit(between(31), 6)).toBeTrue()
  })

  it('passes over a label of no size at the start too', () => {
    const labels = [
      { offset: 0, size: 0 },
      { offset: 10, size: 25 },
      { offset: 30, size: 25 },
    ]

    expect(labelsFit(labels, 6)).toBeFalse()
  })

  it('finds labels of no size fitting, however close', () => {
    expect(labelsFit(evenly(100, 1, 0), 6)).toBeTrue()
  })

  it('measures the room either way along the axis, as up a y axis', () => {
    const labels = [
      { offset: 20, size: 10 },
      { offset: 0, size: 10 },
    ]

    expect(labelsFit(labels, 10)).toBeTrue()
  })
})

// The indexes from 0 that every `step`th of `count` keeps.
function everyNthIndex(count: number, step: number): number[] {
  return Array.from({ length: count }, (_, index) => index).filter(
    (index) => index % step === 0,
  )
}

describe('keptIndexes', () => {
  it('keeps every label where they all fit', () => {
    expect(keptIndexes(evenly(31, 20, 10), 6)).toEqual(everyNthIndex(31, 1))
  })

  it('keeps every nth label, the smallest step at which those kept fit', () => {
    // 14 wide with a gap of 6: 20 from middle to middle, 2 steps of 10.
    expect(keptIndexes(evenly(31, 10, 14), 6)).toEqual(everyNthIndex(31, 2))
    // 25 wide: 31, so 4 steps, as 3 make only 30.
    expect(keptIndexes(evenly(31, 10, 25), 6)).toEqual(everyNthIndex(31, 4))
  })

  it('takes the step by the labels it keeps, not by the widest', () => {
    // Narrow and wide in turn: every second keeps the narrow ones alone.
    const labels = evenly(9, 10, 0).map((label, index) => ({
      ...label,
      size: index % 2 === 0 ? 4 : 30,
    }))

    expect(keptIndexes(labels, 0)).toEqual([0, 2, 4, 6, 8])
  })

  it('keeps the first alone where no two fit', () => {
    expect(keptIndexes(evenly(3, 10, 100), 0)).toEqual([0])
  })

  it('keeps labels of no size too where those that show fit', () => {
    const labels = [
      { offset: 0, size: 10 },
      { offset: 5, size: 0 },
      { offset: 20, size: 10 },
    ]

    expect(keptIndexes(labels, 0)).toEqual([0, 1, 2])
  })

  it('keeps every nth of the labels that show, from the first that shows, and none of no size, where they do not all fit', () => {
    // A label on every odd place alone, 50 wide, 20 apart: every third of
    // them has room, 60 apart.
    const labels = evenly(24, 10, 0).map((label, index) => ({
      ...label,
      size: index % 2 === 1 ? 50 : 0,
    }))

    expect(keptIndexes(labels, 6)).toEqual([1, 7, 13, 19])
  })

  it('keeps every place of labels of no size, however close', () => {
    expect(keptIndexes(evenly(100, 3.7, 0), 6)).toEqual(everyNthIndex(100, 1))
  })

  it('keeps none of none', () => {
    expect(keptIndexes([], 6)).toEqual([])
  })
})

describe('fittingCount', () => {
  // Calls `fittingCount` with `fits`, and tells the counts it asked about.
  function asked(
    count: number,
    fits: (count: number) => boolean,
  ): { count: number; asked: number[] } {
    const counts: number[] = []
    const found = fittingCount(count, (each) => {
      counts.push(each)

      return fits(each)
    })

    return { count: found, asked: counts }
  }

  it('asks for the count itself where its labels fit', () => {
    expect(asked(5, () => true)).toEqual({ count: 5, asked: [5] })
  })

  it('asks for one fewer at a time, down to the most that fit', () => {
    expect(asked(7, (count) => count <= 3)).toEqual({
      count: 3,
      asked: [7, 6, 5, 4, 3],
    })
  })

  it('asks for 2 where no count above it fits, and never for fewer', () => {
    expect(asked(5, () => false)).toEqual({ count: 2, asked: [5, 4, 3] })
  })

  it('takes a count with a fraction one fewer at a time too', () => {
    expect(asked(4.5, (count) => count < 3)).toEqual({
      count: 2.5,
      asked: [4.5, 3.5, 2.5],
    })
  })

  it('keeps a count of 2 or fewer as it is', () => {
    expect(asked(2, () => false)).toEqual({ count: 2, asked: [] })
    expect(asked(1, () => false)).toEqual({ count: 1, asked: [] })
    expect(asked(0, () => false)).toEqual({ count: 0, asked: [] })
  })

  it('keeps a count that is not a finite number as it is', () => {
    expect(asked(NaN, () => false)).toEqual({ count: NaN, asked: [] })
    expect(asked(Infinity, () => false)).toEqual({
      count: Infinity,
      asked: [],
    })
  })
})
