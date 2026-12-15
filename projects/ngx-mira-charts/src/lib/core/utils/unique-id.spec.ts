import { uniqueId } from './unique-id'

describe('uniqueId', () => {
  it('gives an id of its own each time, with the name in it', () => {
    const ids = ['plot-clip', 'plot-clip', 'area-gradient'].map(uniqueId)

    expect(new Set(ids).size).toBe(3)
    expect(ids[0]).toContain('plot-clip')
    expect(ids[2]).toContain('area-gradient')
  })

  // A copy of the library that counts from 0 on its own, or the server, would
  // give the same ids with a number alone.
  it('sets the ids of this copy of the library apart by more than a number', () => {
    expect(uniqueId('plot-clip')).toMatch(/^mira-plot-clip-[a-z0-9]+-\d+$/)
  })
})
