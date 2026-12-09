import { numberOrTimeAt, numberAt, valueAt } from './data'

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

  it('reads -0 as 0', () => {
    expect(Object.is(numberAt({ solar: -0 }, 'solar'), 0)).toBeTrue()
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

describe('numberOrTimeAt', () => {
  it('reads a number under the key', () => {
    expect(numberOrTimeAt({ time: 4.1 }, 'time')).toBe(4.1)
    expect(numberOrTimeAt({ time: -3 }, 'time')).toBe(-3)
    expect(numberOrTimeAt({ time: 0 }, 'time')).toBe(0)
  })

  it('reads -0 as 0', () => {
    expect(Object.is(numberOrTimeAt({ time: -0 }, 'time'), 0)).toBeTrue()
  })

  it('reads a date as its time in ms', () => {
    const day = Date.UTC(2026, 0, 15)

    expect(numberOrTimeAt({ time: new Date(day) }, 'time')).toBe(day)
  })

  it('gives null for an invalid date, and where numberAt gives null', () => {
    expect(numberOrTimeAt({ time: new Date('soon') }, 'time')).toBeNull()
    expect(numberOrTimeAt({}, 'time')).toBeNull()
    expect(numberOrTimeAt({ time: null }, 'time')).toBeNull()
    expect(numberOrTimeAt({ time: NaN }, 'time')).toBeNull()
    expect(numberOrTimeAt({ time: Infinity }, 'time')).toBeNull()
    expect(numberOrTimeAt({ time: '2026-01-15' }, 'time')).toBeNull()
  })
})
