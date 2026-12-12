import { type AxisScale, type Tick, categoryScale, numberScale } from './scale'
import { labelTicks, tickValueFormat, valueFormat } from './format'

// Ticks at these values: where they are doesn't change how they read.
function ticksAt(...values: number[]): Tick[] {
  return values.map((value) => ({ value, offset: 0 }))
}

describe('labelTicks', () => {
  const labels = ['Heat pump', 'Car', '1000']

  // A scale of 3 categories, and one of numbers from 0 to 1000.
  const categories: AxisScale = categoryScale(3, [0, 300], 'bands')
  const numbers: AxisScale = numberScale([0, 1000], [0, 300], [0, 500, 1000])

  it('labels a tick of categories with the label of its datum, as it is', () => {
    expect(
      labelTicks(categories, labels, (value) => `#${value}`, 'en').map(
        ({ label }) => label,
      ),
    ).toEqual(['Heat pump', 'Car', '1000'])
  })

  it('labels a tick of numbers as the format writes its value', () => {
    expect(
      labelTicks(numbers, labels, (value) => `${value} kWh`, 'en').map(
        ({ label }) => label,
      ),
    ).toEqual(['0 kWh', '500 kWh', '1000 kWh'])
  })

  it('labels a tick of numbers in the locale without a format', () => {
    expect(
      labelTicks(numbers, labels, undefined, 'de').map(({ label }) => label),
    ).toEqual(['0', '500', '1.000'])
  })

  it('keeps each tick where the scale puts it', () => {
    expect(
      labelTicks(numbers, labels, undefined, 'en').map(({ value, offset }) => [
        value,
        offset,
      ]),
    ).toEqual([
      [0, 0],
      [500, 150],
      [1000, 300],
    ])
  })
})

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
