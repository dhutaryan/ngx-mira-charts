import { paletteSlots } from './palette'

// The slots as [item, slot] pairs, in the order the map gives them.
function pairs<T>(slots: ReadonlyMap<T, number>): Array<[T, number]> {
  return [...slots]
}

describe('paletteSlots', () => {
  it('gives the items the slots in their order, from 0', () => {
    expect(pairs(paletteSlots(['a', 'b', 'c']))).toEqual([
      ['a', 0],
      ['b', 1],
      ['c', 2],
    ])
  })

  it('gives no slot when there are no items', () => {
    expect(paletteSlots([]).size).toBe(0)
  })

  it('keeps the slot of each item that stays, as the items before it leave', () => {
    const previous = paletteSlots(['a', 'b', 'c'])

    expect(pairs(paletteSlots(['b', 'c'], previous))).toEqual([
      ['b', 1],
      ['c', 2],
    ])
    expect(pairs(paletteSlots(['c'], previous))).toEqual([['c', 2]])
  })

  it('gives a new item the first slot no item has, one an item left', () => {
    const previous = paletteSlots(['a', 'b', 'c'])

    expect(pairs(paletteSlots(['a', 'c', 'd'], previous))).toEqual([
      ['a', 0],
      ['c', 2],
      ['d', 1],
    ])
  })

  it('gives the new items the free slots in the order they come, then the slots past the last', () => {
    const previous = new Map([
      ['a', 0],
      ['c', 2],
    ])

    expect(pairs(paletteSlots(['d', 'a', 'e', 'c', 'f'], previous))).toEqual([
      ['d', 1],
      ['a', 0],
      ['e', 3],
      ['c', 2],
      ['f', 4],
    ])
  })

  it('takes an item that comes back for a new one, which gets the first free slot', () => {
    const all = paletteSlots(['a', 'b', 'c'])

    // The slot it had, when that's the first free one…
    expect(
      paletteSlots(['a', 'b', 'c'], paletteSlots(['a', 'c'], all)).get('b'),
    ).toBe(1)
    // …and otherwise the first free one, whatever it had.
    expect(paletteSlots(['b', 'c'], paletteSlots(['c'], all)).get('b')).toBe(0)
  })

  it('gives an item that comes twice one slot, at its first place', () => {
    expect(pairs(paletteSlots(['x', 'y', 'x', 'z']))).toEqual([
      ['x', 0],
      ['y', 1],
      ['z', 2],
    ])
  })

  it('tells the items apart by identity, not by their content', () => {
    const a = { key: 'solar' }
    const twin = { key: 'solar' }
    const slots = paletteSlots([twin, a], paletteSlots([a]))

    expect(slots.get(a)).toBe(0)
    expect(slots.get(twin)).toBe(1)
  })
})
