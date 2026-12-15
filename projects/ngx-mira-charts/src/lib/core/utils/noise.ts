/**
 * How far past a round step, or past an end of a domain, a value still counts
 * as right at it, as a share of the step or of the domain: by the noise of
 * floating point. 0.30000000000000004 / 3 doesn't take a step twice as big, and
 * 0.30000000000000004 isn't past an end at 0.3.
 *
 * @internal
 */
export const NOISE = 1e-9

/**
 * A number without the noise of floating point, which sums and products of
 * decimals carry in their last digits: the first 12 are kept. 0.2 + 0.4 is
 * 0.6000000000000001, and an axis would round that out to 0.7; 0.28 * 100 is
 * 28.000000000000004, past an end at 28.
 *
 * @internal
 */
export function withoutNoise(value: number): number {
  return Number(value.toPrecision(12))
}
