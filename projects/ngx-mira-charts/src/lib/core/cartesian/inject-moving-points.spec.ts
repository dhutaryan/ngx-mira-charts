import { provideZonelessChangeDetection, signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'

import type { Point } from '../utils/path'
import { pointsBetween } from '../utils/tween'
import { MiraCartesianContext } from './cartesian-context'
import { injectMovingPoints } from './inject-moving-points'

// What a series draws, with a chart of which it reads only the progress,
// which the spec sets. The specs of the series show the rest, in a chart.
describe('injectMovingPoints', () => {
  const before: Point[] = [
    { x: 0, y: 100 },
    { x: 50, y: 20 },
  ]
  const after: Point[] = [
    { x: 0, y: 40 },
    { x: 50, y: 60 },
  ]

  function setUp() {
    const progress = signal(1)
    const target = signal<ReadonlyArray<Point | null>>(before)

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: MiraCartesianContext,
          useValue: { animationProgress: progress },
        },
      ],
    })

    const moving = TestBed.runInInjectionContext(() =>
      injectMovingPoints(target),
    )

    // Drawn as it is now, as after a render: where a move starts from.
    moving()
    TestBed.tick()

    return { progress, target, moving }
  }

  it('draws its target itself on its first render', () => {
    const { target, moving } = setUp()

    expect(moving()).toBe(target())
  })

  it('draws the points between what it drew and its target, at the share of the move done', () => {
    const { progress, target, moving } = setUp()

    progress.set(0.5)
    target.set(after)

    expect(moving()).toEqual(pointsBetween(before, after, 0.5))
  })

  it('draws its target itself where the move is done, or where there is none', () => {
    const { progress, target, moving } = setUp()

    progress.set(0.5)
    target.set(after)
    progress.set(1)

    expect(moving()).toBe(target())
  })

  it('needs an injection context', () => {
    expect(() => injectMovingPoints(signal([]))).toThrowError(/NG0203/)
  })

  it('draws its target itself where it is drawn already, as another series moves', () => {
    const { progress, target, moving } = setUp()

    progress.set(0.5)
    target.set(before.map((point) => ({ ...point })))

    expect(moving()).toBe(target())
  })

  it('draws its target itself as it is hidden, with no points left to move', () => {
    const { progress, target, moving } = setUp()

    progress.set(0.5)
    target.set([])

    expect(moving()).toBe(target())
  })

  it('draws its target itself as it is shown again, with no points to move from', () => {
    const { progress, target, moving } = setUp()

    // Hidden, and drawn so.
    target.set([])
    moving()
    TestBed.tick()

    progress.set(0.5)
    target.set(after)

    expect(moving()).toBe(target())
  })

  it('draws its target itself as a point comes alone, the others staying put', () => {
    const { progress, target, moving } = setUp()

    progress.set(0.5)
    target.set([...before, { x: 100, y: 50 }])

    expect(moving()).toBe(target())
  })
})
