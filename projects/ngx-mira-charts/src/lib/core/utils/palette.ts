/**
 * The slot each item takes in the palette, the place of its color there,
 * from 0. An item with a slot in `previous` keeps it, and each new item
 * takes the first slot no item has, in the order the items come. So no two
 * items share a slot, and an item keeps its slot, and its color, while the
 * items around it come and go: an item that leaves frees its slot for the
 * next one that comes, and one that comes back is a new one. With no
 * `previous`, as on a chart's first render, the items take the slots in their
 * order: 0, 1, 2…
 *
 * Items are told apart by identity, as the keys of a `Map` are: a series
 * created again, as in an `@if`, is a new item. An item that comes twice
 * takes one slot, at its first place.
 *
 * @internal
 */
export function paletteSlots<T>(
  items: readonly T[],
  previous: ReadonlyMap<T, number> = new Map(),
): ReadonlyMap<T, number> {
  // The slots the items that stay keep, and, as they're given, the new ones.
  const taken = new Set<number>()

  for (const item of items) {
    const slot = previous.get(item)

    if (slot !== undefined) taken.add(slot)
  }

  const slots = new Map<T, number>()
  let free = 0

  for (const item of items) {
    if (slots.has(item)) continue

    let slot = previous.get(item)

    if (slot === undefined) {
      while (taken.has(free)) free++

      slot = free
      taken.add(slot)
    }

    slots.set(item, slot)
  }

  return slots
}
