import { numberAt, valueAt } from './data'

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
