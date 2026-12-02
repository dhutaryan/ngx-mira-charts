import { extentOf, numberAt, valueAt } from './data'

describe('valueAt', () => {
  it('reads the value under the key, whatever it is', () => {
    expect(valueAt({ hour: '12:00' }, 'hour')).toBe('12:00')
    expect(valueAt({ solar: 4.1 }, 'solar')).toBe(4.1)
    expect(valueAt({}, 'solar')).toBeUndefined()
  })
})

describe('numberAt', () => {
  it('reads a number under the key', () => {
    expect(numberAt({ solar: 4.1 }, 'solar')).toBe(4.1)
    expect(numberAt({ solar: -3 }, 'solar')).toBe(-3)
    expect(numberAt({ solar: 0 }, 'solar')).toBe(0)
  })

  it('gives null for no value, null, NaN, an infinity, or what is not a number', () => {
    expect(numberAt({}, 'solar')).toBeNull()
    expect(numberAt({ solar: undefined }, 'solar')).toBeNull()
    expect(numberAt({ solar: null }, 'solar')).toBeNull()
    expect(numberAt({ solar: NaN }, 'solar')).toBeNull()
    expect(numberAt({ solar: Infinity }, 'solar')).toBeNull()
    expect(numberAt({ solar: -Infinity }, 'solar')).toBeNull()
    expect(numberAt({ solar: '4.1' }, 'solar')).toBeNull()
    expect(numberAt({ solar: true }, 'solar')).toBeNull()
  })
})

describe('extentOf', () => {
  it('gives the smallest and the largest number under the keys, across the data', () => {
    const data = [
      { solar: 5, usage: 3 },
      { solar: 2, usage: 9 },
      { solar: 8, usage: -1 },
    ]

    expect(extentOf(data, ['solar'])).toEqual([2, 8])
    expect(extentOf(data, ['solar', 'usage'])).toEqual([-1, 9])
  })

  it('gives both ends below zero for values all below zero', () => {
    expect(extentOf([{ usage: -3 }, { usage: -7 }], ['usage'])).toEqual([
      -7, -3,
    ])
  })

  it('skips what has no number to plot', () => {
    const data = [
      { solar: null },
      { solar: 4 },
      { solar: 'n/a' },
      { solar: NaN },
      {},
      { solar: 2 },
    ]

    expect(extentOf(data, ['solar'])).toEqual([2, 4])
  })

  it('skips a key with no number, but not the keys after it', () => {
    const data = [
      { solar: null, usage: 7 },
      { solar: 2, usage: null },
    ]

    expect(extentOf(data, ['solar', 'usage'])).toEqual([2, 7])
  })

  it('gives a single number as both ends', () => {
    expect(extentOf([{ solar: 5 }], ['solar'])).toEqual([5, 5])
  })

  it('gives null when there is no number at all', () => {
    expect(extentOf([], ['solar'])).toBeNull()
    expect(extentOf([{ solar: 5 }], [])).toBeNull()
    expect(extentOf([{ solar: null }, { usage: 2 }], ['solar'])).toBeNull()
  })
})
