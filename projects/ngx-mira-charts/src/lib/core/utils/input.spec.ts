import { optionalNumber, optionalNumberOrTime } from './input'

describe('optionalNumber', () => {
  it('takes a number, and a number written as an attribute', () => {
    expect(optionalNumber(640)).toBe(640)
    expect(optionalNumber('640')).toBe(640)
    expect(optionalNumber('0')).toBe(0)
  })

  it('takes no value, an empty one and one that is not a finite number as none', () => {
    expect(optionalNumber(undefined)).toBeUndefined()
    expect(optionalNumber(null)).toBeUndefined()
    expect(optionalNumber('')).toBeUndefined()
    expect(optionalNumber('auto')).toBeUndefined()
    expect(optionalNumber(Infinity)).toBeUndefined()
  })
})

describe('optionalNumberOrTime', () => {
  it('takes a date as its time in ms', () => {
    expect(optionalNumberOrTime(new Date(1_768_435_200_000))).toBe(
      1_768_435_200_000,
    )
  })

  it('takes a number, and no value, as optionalNumber does', () => {
    expect(optionalNumberOrTime(0)).toBe(0)
    expect(optionalNumberOrTime('40')).toBe(40)
    expect(optionalNumberOrTime(undefined)).toBeUndefined()
    expect(optionalNumberOrTime(null)).toBeUndefined()
  })

  it('takes an invalid date as none', () => {
    expect(optionalNumberOrTime(new Date('Tuesday'))).toBeUndefined()
  })
})
