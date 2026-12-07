import { radiusOf, sliceAngles } from './pie'

const TAU = 2 * Math.PI

// Decimals above zero at many magnitudes, the same on every run: a
// Park–Miller generator, exact in a double.
function decimals(seed: number, count: number): number[] {
  let state = seed

  return Array.from({ length: count }, () => {
    state = (state * 16_807) % 2_147_483_647

    return (state / 2_147_483_647) * 10 ** ((state % 9) - 4)
  })
}

describe('sliceAngles', () => {
  it('gives each value its share of the circle, from 12 o’clock round, in their order', () => {
    expect(sliceAngles([1, 1, 2])).toEqual([
      { start: 0, end: Math.PI / 2 },
      { start: Math.PI / 2, end: Math.PI },
      { start: Math.PI, end: TAU },
    ])
  })

  it('gives a value that is not above zero, or none, no slice and no room', () => {
    expect(sliceAngles([1, null, 0, -1, 1])).toEqual([
      { start: 0, end: Math.PI },
      null,
      null,
      null,
      { start: Math.PI, end: TAU },
    ])
  })

  it('gives a value alone the whole circle', () => {
    expect(sliceAngles([5])).toEqual([{ start: 0, end: TAU }])
    expect(sliceAngles([null, 0.25, -3])).toEqual([
      null,
      { start: 0, end: TAU },
      null,
    ])
  })

  it('gives no slices to values that add up past the largest number, and halves to two that add up to just under it', () => {
    expect(sliceAngles([1e308, 1e308, null])).toEqual([null, null, null])
    expect(sliceAngles([8e307, 8e307])).toEqual([
      { start: 0, end: Math.PI },
      { start: Math.PI, end: TAU },
    ])
  })

  it('gives no slices without a value above zero', () => {
    expect(sliceAngles([0, null, -2])).toEqual([null, null, null])
    expect(sliceAngles([])).toEqual([])
  })

  it('starts each slice where the one before ends, and ends the last at the whole circle exactly', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const values = decimals(seed, 1 + (seed % 12))
      const slices = sliceAngles(values).filter((slice) => slice !== null)

      expect(slices[0]?.start).withContext(`seed ${seed}`).toBe(0)
      slices.slice(1).forEach((slice, index) => {
        expect(slice.start).withContext(`seed ${seed}`).toBe(slices[index].end)
      })
      expect(slices.at(-1)?.end).withContext(`seed ${seed}`).toBe(TAU)
    }
  })
})

describe('radiusOf', () => {
  it('takes a number as px', () => {
    expect(radiusOf(40, 200)).toBe(40)
    expect(radiusOf(-5, 200)).toBe(-5)
  })

  it('takes text with a number as px', () => {
    expect(radiusOf('40', 200)).toBe(40)
    expect(radiusOf(' 12.5 ', 200)).toBe(12.5)
  })

  it('takes text with a % as a share of the room', () => {
    expect(radiusOf('60%', 200)).toBe(120)
    expect(radiusOf(' 12.5% ', 200)).toBe(25)
  })

  it('takes nothing, and what is not a radius, as none', () => {
    for (const value of [
      undefined,
      null,
      NaN,
      Infinity,
      '',
      ' ',
      '%',
      ' %',
      'auto',
      '40px',
      '60 %%',
      'Infinity',
      '-Infinity%',
      '1e400',
    ]) {
      expect(radiusOf(value, 200)).withContext(String(value)).toBeNull()
    }
  })
})
