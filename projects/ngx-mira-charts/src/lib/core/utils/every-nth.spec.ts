import { everyNth } from './every-nth'

describe('everyNth', () => {
  const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g']

  it('keeps every nth item, from the first', () => {
    expect(everyNth(items, 1)).toEqual(items)
    expect(everyNth(items, 3)).toEqual(['a', 'd', 'g'])
  })

  it('keeps the first alone with a step of all of them, or more', () => {
    expect(everyNth(items, 7)).toEqual(['a'])
    expect(everyNth(items, 10)).toEqual(['a'])
  })
})
