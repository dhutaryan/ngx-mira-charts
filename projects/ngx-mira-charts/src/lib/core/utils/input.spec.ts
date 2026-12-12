import { optionalNumber } from './input'

describe('optionalNumber', () => {
  it('takes a number, and a number written as an attribute', () => {
    expect(optionalNumber(640)).toBe(640)
    expect(optionalNumber('640')).toBe(640)
    expect(optionalNumber('0')).toBe(0)
  })

  it('takes no value, an empty one and one that is not a number as none', () => {
    expect(optionalNumber(undefined)).toBeUndefined()
    expect(optionalNumber(null)).toBeUndefined()
    expect(optionalNumber('')).toBeUndefined()
    expect(optionalNumber('auto')).toBeUndefined()
  })
})
