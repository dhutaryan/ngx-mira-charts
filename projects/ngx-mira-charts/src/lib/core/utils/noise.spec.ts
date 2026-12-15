import { withoutNoise } from './noise'

describe('withoutNoise', () => {
  it('drops the noise of a sum and of a product of decimals', () => {
    expect(withoutNoise(0.2 + 0.4)).toBe(0.6)
    expect(withoutNoise(0.28 * 100)).toBe(28)
    expect(withoutNoise(-0.1 * 3)).toBe(-0.3)
  })

  it('keeps a number of up to 12 digits as it is', () => {
    expect(withoutNoise(123456.789012)).toBe(123456.789012)
    expect(withoutNoise(0)).toBe(0)
  })
})
