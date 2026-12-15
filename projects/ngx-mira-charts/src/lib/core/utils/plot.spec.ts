import { isOnPlot, runsPastPlot } from './plot'

describe('isOnPlot', () => {
  // From 10 to 110 across, and from 20 to 70 down.
  const plot = { left: 10, top: 20, width: 100, height: 50 }

  it('finds a point on the plot, its edges included', () => {
    expect(isOnPlot({ x: 60, y: 45 }, plot)).toBeTrue()
    expect(isOnPlot({ x: 10, y: 20 }, plot)).toBeTrue()
    expect(isOnPlot({ x: 110, y: 70 }, plot)).toBeTrue()
  })

  it('finds none past any of its edges', () => {
    expect(isOnPlot({ x: 9, y: 45 }, plot)).toBeFalse()
    expect(isOnPlot({ x: 111, y: 45 }, plot)).toBeFalse()
    expect(isOnPlot({ x: 60, y: 19 }, plot)).toBeFalse()
    expect(isOnPlot({ x: 60, y: 71 }, plot)).toBeFalse()
  })

  // A value right at the end of its axis can land past the edge by the noise
  // of floating point: 19.999999999999986 for 20.
  it('takes a point up to half a px past an edge as on it', () => {
    expect(isOnPlot({ x: 9.5, y: 19.5 }, plot)).toBeTrue()
    expect(isOnPlot({ x: 110.5, y: 70.5 }, plot)).toBeTrue()
    expect(isOnPlot({ x: 9.4, y: 45 }, plot)).toBeFalse()
    expect(isOnPlot({ x: 60, y: 70.6 }, plot)).toBeFalse()
  })
})

describe('runsPastPlot', () => {
  // From 20 to 70 down.
  const plot = { left: 10, top: 20, width: 100, height: 50 }

  it('finds a point past the top or the bottom among those on the plot, and the gaps', () => {
    const points = [{ x: 60, y: 20 }, null, { x: 70, y: 70 }]

    expect(runsPastPlot(points, plot)).toBeFalse()
    expect(runsPastPlot([...points, { x: 80, y: 19 }], plot)).toBeTrue()
    expect(runsPastPlot([...points, { x: 80, y: 71 }], plot)).toBeTrue()
    expect(runsPastPlot([], plot)).toBeFalse()
  })

  it('takes a point past a side as on the plot: its path is cut there', () => {
    expect(runsPastPlot([{ x: 200, y: 45 }], plot)).toBeFalse()
  })

  it('finds an area that runs past it with its line, or with what it rests on', () => {
    expect(runsPastPlot([{ x: 60, y: 45, base: 70 }], plot)).toBeFalse()
    expect(runsPastPlot([{ x: 60, y: 10, base: 70 }], plot)).toBeTrue()
    expect(runsPastPlot([{ x: 60, y: 45, base: 80 }], plot)).toBeTrue()
  })
})
