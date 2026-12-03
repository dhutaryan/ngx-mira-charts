import { type Span, type StackMember, stackSpans } from './stack'

// A span as [start, end], or null, to read the expectations at a glance.
function ends(
  spans: ReadonlyArray<Span | null>,
): Array<[number, number] | null> {
  return spans.map((span) => (span ? [span.start, span.end] : null))
}

// The keys as series of one stack, in the order given.
function stack(...keys: string[]): StackMember[] {
  return keys.map((dataKey) => ({ dataKey, stackId: 's' }))
}

describe('stackSpans', () => {
  it('runs a series without a stack from zero to each value', () => {
    const [spans] = stackSpans(
      [{ a: 3 }, { a: -2 }, { a: 0 }],
      [{ dataKey: 'a' }],
    )

    expect(spans).toEqual([
      { value: 3, start: 0, end: 3 },
      { value: -2, start: 0, end: -2 },
      { value: 0, start: 0, end: 0 },
    ])
  })

  it('breaks a series without a stack where it has no number to plot', () => {
    const data = [
      { a: 1 },
      {},
      { a: null },
      { a: NaN },
      { a: '4' },
      { a: Infinity },
      { a: 2 },
    ]

    const [spans] = stackSpans(data, [{ dataKey: 'a' }])

    expect(ends(spans)).toEqual([[0, 1], null, null, null, null, null, [0, 2]])
  })

  it('leaves the values of a series without a stack as they are', () => {
    // A sum the app worked out: a value of the data, not of the stack.
    const [[span]] = stackSpans([{ a: 0.1 + 0.2 }], [{ dataKey: 'a' }])

    expect(span?.end).toBe(0.30000000000000004)
  })

  it('stacks each value on the end of the one before, in the order the series come', () => {
    const spans = stackSpans(
      [
        { a: 1, b: 2, c: 3 },
        { a: 4, b: 5, c: 6 },
      ],
      stack('a', 'b', 'c'),
    )

    expect(spans.map(ends)).toEqual([
      [
        [0, 1],
        [0, 4],
      ],
      [
        [1, 3],
        [4, 9],
      ],
      [
        [3, 6],
        [9, 15],
      ],
    ])
  })

  it('stacks the values below zero down from zero, apart from those above', () => {
    const spans = stackSpans(
      [{ a: 2, b: -1, c: 3, d: -4 }],
      stack('a', 'b', 'c', 'd'),
    )

    expect(spans.map(ends)).toEqual([[[0, 2]], [[0, -1]], [[2, 5]], [[-1, -5]]])
  })

  it('keeps each stack apart, and a series without one on zero', () => {
    const spans = stackSpans(
      [{ a: 1, b: 2, c: 3, d: 4 }],
      [
        { dataKey: 'a', stackId: 's' },
        { dataKey: 'b', stackId: 't' },
        { dataKey: 'c', stackId: 's' },
        { dataKey: 'd' },
      ],
    )

    expect(spans.map(ends)).toEqual([[[0, 1]], [[0, 2]], [[1, 4]], [[0, 4]]])
  })

  it('stacks two series of one key as two', () => {
    const spans = stackSpans([{ a: 1 }], stack('a', 'a'))

    expect(spans.map(ends)).toEqual([[[0, 1]], [[1, 2]]])
  })

  it('rests a zero on the values above zero, in a series that goes above zero', () => {
    // Solar is 0 at night, on top of what comes from the grid.
    const [, solar] = stackSpans(
      [
        { grid: 0.6, solar: 0 },
        { grid: 0.2, solar: 1.4 },
      ],
      stack('grid', 'solar'),
    )

    expect(solar).toEqual([
      { value: 0, start: 0.6, end: 0.6 },
      { value: 1.4, start: 0.2, end: 1.6 },
    ])
  })

  it('rests a zero below zero, in a series that never goes above zero', () => {
    // Export is 0 at night: it stays at zero, not on top of what's used.
    const [, , exported] = stackSpans(
      [
        { solar: 0, grid: 0.6, export: 0 },
        { solar: 1.9, grid: 0, export: -2.1 },
      ],
      stack('solar', 'grid', 'export'),
    )

    expect(ends(exported)).toEqual([
      [0, 0],
      [0, -2.1],
    ])
  })

  it('rests a zero on the values below it, in a stack all below zero', () => {
    const [, b] = stackSpans(
      [
        { a: -3, b: -2 },
        { a: -3, b: 0 },
      ],
      stack('a', 'b'),
    )

    expect(ends(b)).toEqual([
      [-3, -5],
      [-3, -3],
    ])
  })

  it("rests a series of zeros on its stack's side, not on the axis", () => {
    // No battery in use, above zero: it lies on solar, and the grid on it.
    const [, battery, grid] = stackSpans(
      [
        { solar: 1, battery: 0, grid: 1 },
        { solar: 2, battery: 0, grid: 1 },
      ],
      stack('solar', 'battery', 'grid'),
    )
    // The same series in a stack all below zero.
    const [, below] = stackSpans(
      [
        { a: -3, b: 0 },
        { a: -1, b: 0 },
      ],
      stack('a', 'b'),
    )

    expect(ends(battery)).toEqual([
      [1, 1],
      [2, 2],
    ])
    expect(ends(grid)).toEqual([
      [1, 2],
      [2, 3],
    ])
    expect(ends(below)).toEqual([
      [-3, -3],
      [-1, -1],
    ])
  })

  it('rests a missing value where a zero would, with no height, and the next value on it', () => {
    const [, b, c] = stackSpans(
      [
        { a: 1, b: 2, c: 3 },
        { a: 1, c: 3 },
      ],
      stack('a', 'b', 'c'),
    )

    expect(b[1]).toEqual({ value: null, start: 1, end: 1 })
    expect(ends(c)).toEqual([
      [3, 6],
      [1, 4],
    ])
  })

  it('rests a missing value below zero, in a series that never goes above zero', () => {
    const [, b] = stackSpans([{ a: 2, b: -1 }, { a: 2 }], stack('a', 'b'))

    expect(b[1]).toEqual({ value: null, start: 0, end: 0 })
  })

  it('rests a zero, and a missing value, above zero in a series that goes both ways', () => {
    const [, b] = stackSpans(
      [{ a: 1, b: -1 }, { a: 1, b: 0 }, { a: 1 }, { a: 1, b: 2 }],
      stack('a', 'b'),
    )

    expect(b).toEqual([
      { value: -1, start: 0, end: -1 },
      { value: 0, start: 1, end: 1 },
      { value: null, start: 1, end: 1 },
      { value: 2, start: 1, end: 3 },
    ])
  })

  it('takes what is not a finite number, in a stack, as no value', () => {
    const [, b] = stackSpans(
      [
        { a: 1, b: NaN },
        { a: 1, b: '2' },
        { a: 1, b: Infinity },
        { a: 1, b: null },
        { a: 1, b: 2 },
      ],
      stack('a', 'b'),
    )

    expect(b.map((span) => span?.value)).toEqual([null, null, null, null, 2])
  })

  it('gives a series in a stack with no value at all no spans, and rests the next one as if it were not there', () => {
    const [, b, c] = stackSpans(
      [
        { a: 1, c: 3 },
        { a: 2, b: 'n/a', c: 4 },
      ],
      stack('a', 'b', 'c'),
    )

    expect(b).toEqual([null, null])
    expect(ends(c)).toEqual([
      [1, 4],
      [2, 6],
    ])
  })

  it('rounds the ends of a stack, past which sums of decimals carry the noise of floating point', () => {
    const [, b] = stackSpans([{ a: 0.2, b: 0.4 }], stack('a', 'b'))
    const [, d] = stackSpans([{ c: -0.2, d: -0.4 }], stack('c', 'd'))

    expect(b[0]).toEqual({ value: 0.4, start: 0.2, end: 0.6 })
    expect(d[0]).toEqual({ value: -0.4, start: -0.2, end: -0.6 })
  })

  it('rounds a long stack of decimals to its sum, each value resting on the end before it', () => {
    const keys = Array.from({ length: 10 }, (_, index) => `k${index}`)
    const datum = Object.fromEntries(keys.map((key) => [key, 0.1]))
    const spans = stackSpans([datum], stack(...keys)).map(([span]) => span)

    expect(spans[9]?.end).toBe(1)

    for (let index = 1; index < spans.length; index++) {
      expect(spans[index]?.start).toBe(spans[index - 1]?.end)
    }
  })

  it('rounds what a stack gives, not the sums on the way', () => {
    // Rounded on the way, three thirds come to 0.999999999999.
    const third = 1 / 3
    const [, , c] = stackSpans(
      [{ a: third, b: third, c: third }],
      stack('a', 'b', 'c'),
    )

    expect(c[0]?.end).toBe(1)
  })

  it('rounds a stack to 12 significant digits, however big or small, and keeps the value', () => {
    const [[big], [small]] = stackSpans(
      [{ a: 1234567890123, b: 2e-13 }],
      [
        { dataKey: 'a', stackId: 's' },
        { dataKey: 'b', stackId: 't' },
      ],
    )

    expect(big).toEqual({ value: 1234567890123, start: 0, end: 1234567890120 })
    expect(small?.end).toBe(2e-13)
  })

  it('gives no spans without series, and none per series without data', () => {
    expect(stackSpans([{ a: 1 }], [])).toEqual([])
    expect(
      stackSpans([], [{ dataKey: 'a' }, { dataKey: 'b', stackId: 's' }]),
    ).toEqual([[], []])
  })
})
