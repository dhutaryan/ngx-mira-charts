import type { Tick } from './scale'
import { tickValueFormat, valueFormat } from './format'

// Ticks at these values: where they are doesn't change how they read.
function ticksAt(...values: number[]): Tick[] {
  return values.map((value) => ({ value, offset: 0 }))
}

describe('tickValueFormat', () => {
  it('gives as many decimals as the ticks have', () => {
    const halves = tickValueFormat(ticksAt(0, 0.5, 1), 'en')

    expect(halves(0.5)).toBe('0.5')
    expect(halves(1)).toBe('1')
    expect(tickValueFormat(ticksAt(0, 0.1), 'en')(0.25)).toBe('0.3')
  })

  it('gives as many decimals as the ticks have, whatever their steps', () => {
    const quarters = tickValueFormat(ticksAt(0, 2.5, 5, 7.25), 'en')

    expect(quarters(2.5)).toBe('2.5')
    expect(quarters(7.25)).toBe('7.25')
  })

  it('reads as numbers in the locale, with no decimals for a step of 1 or more', () => {
    const thousands = tickValueFormat(ticksAt(0, 2000), 'en')

    expect(thousands(2000)).toBe('2,000')
    expect(thousands(2000.4)).toBe('2,000')
    expect(tickValueFormat(ticksAt(0, 0.5), 'de')(0.5)).toBe('0,5')
  })

  it('reads a value of -0 as "0"', () => {
    expect(tickValueFormat(ticksAt(0, 1), 'en')(-0)).toBe('0')
  })

  it('counts the decimals short of the noise of floating point', () => {
    const tenths = tickValueFormat(
      ticksAt(...[0, 1, 2, 3].map((step) => step * 0.1)),
      'en',
    )

    expect(tenths(3 * 0.1)).toBe('0.3')
    expect(tenths(0.35)).toBe('0.4')
  })

  it('gives a single tick its own decimals, and no decimals for none', () => {
    expect(tickValueFormat(ticksAt(0.5), 'en')(0.5)).toBe('0.5')
    expect(tickValueFormat([], 'en')(3.25)).toBe('3')
  })

  it('keeps to 20 decimals, for the same value twice too', () => {
    expect(tickValueFormat(ticksAt(5, 5, 10), 'en')(10)).toBe('10')
    expect(tickValueFormat(ticksAt(1e-30, 2e-30), 'en')(1e-30)).toBe('0')
    expect(tickValueFormat(ticksAt(0, 1.5e-20), 'en')(1.5e-20)).toBe(
      '0.00000000000000000002',
    )
  })
})

describe('valueFormat', () => {
  const format = valueFormat('en')

  it('gives three decimals at most', () => {
    expect(format(1234.5678)).toBe('1,234.568')
    expect(format(12.3456)).toBe('12.346')
    expect(format(2)).toBe('2')
  })

  it('gives three digits of their own to values below 1', () => {
    expect(format(0.00041234)).toBe('0.000412')
    expect(format(-0.25)).toBe('-0.25')
  })

  it('reads a value of -0 as "0"', () => {
    expect(format(-0)).toBe('0')
  })

  it('reads as numbers in the locale', () => {
    expect(valueFormat('de')(1234.5)).toBe('1.234,5')
  })
})
