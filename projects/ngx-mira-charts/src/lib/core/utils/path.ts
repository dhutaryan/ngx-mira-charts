import type { PlotArea } from '../types'

/** A point in px within a chart's svg. */
export type Point = {
  readonly x: number
  readonly y: number
}

/**
 * How a line goes from one value to the next: straight, or along a smooth
 * curve that never overshoots the values (`monotone`).
 */
export type LineCurve = 'linear' | 'monotone'

/**
 * The svg path of a line through the points. The line breaks where a point is
 * null, and picks up again at the next one. Given the plot, it's cut right at
 * its sides.
 *
 * @internal
 */
export function linePath(
  points: ReadonlyArray<Point | null>,
  curve: LineCurve,
  plot?: PlotArea,
): string {
  return runsOf(points)
    .flatMap((run) => cutAtSides(knotsOf(run, curve), plot))
    .map(pathThrough)
    .join('')
}

/**
 * A point of an area: where its line goes, and `base`, the y its fill reaches
 * to under it, or over it, in px within the svg as the point's own.
 *
 * @internal
 */
export type AreaPoint = Point & { readonly base: number }

/**
 * The svg path of the area between a line through the points and their
 * bases: for each stretch of points between the nulls, the line, as
 * `linePath` draws it, then on to the base of its last point, back through
 * the bases on the same curve, and closed. Where a point is null, the area
 * breaks, as the line does, and given the plot, it's cut at its sides. What
 * d3-shape's `area` draws, with a `y0` per point.
 *
 * @internal
 */
export function areaPath(
  points: ReadonlyArray<AreaPoint | null>,
  curve: LineCurve,
  plot?: PlotArea,
): string {
  return runsOf(points)
    .flatMap((run) => {
      const bases = run.map(({ x, base }) => ({ x, y: base }))
      const lines = cutAtSides(knotsOf(run, curve), plot)
      // Cut at the same places, so in as many parts.
      const baseLines = cutAtSides(knotsOf(bases, curve), plot)

      // The bases go on from the end of the line, rather than start a path
      // of their own: their M becomes an L.
      return lines.map((line, part) => {
        const back = pathThrough([...baseLines[part]].reverse())

        return `${pathThrough(line)}L${back.slice(1)}Z`
      })
    })
    .join('')
}

/**
 * The svg path of a slice of a pie around 0,0, from the angle `start` to
 * `end`, in radians clockwise from 12 o'clock: from the middle out to
 * `outer`, or, with an `inner` radius, the slice of the ring between the
 * two, whichever is bigger the outer edge. A slice of the whole circle is the
 * circle, or the ring. What d3-shape's `arc` draws.
 *
 * @internal
 */
export function slicePath(
  inner: number,
  outer: number,
  start: number,
  end: number,
): string {
  const hole = Math.min(inner, outer)
  const rim = Math.max(inner, outer)
  // The two radii as the path writes them, to the hundredth of a px.
  const rimRounded = round(rim)
  const holeRounded = round(hole)
  const from = xy(onCircle(rim, start))

  // Drawn as the whole circle, or the whole ring, with no edge across it
  // from the middle out. A slice whose ends meet that isn't past half the
  // circle is too thin to show.
  if (wholeSlice(rim, start, end)) {
    const r = rimRounded
    const circle = `M0,${-r}A${r},${r},0,1,1,0,${r}A${r},${r},0,1,1,0,${-r}Z`
    const h = holeRounded

    // The hole goes round the other way, so it stays empty.
    return h === 0
      ? circle
      : `${circle}M0,${-h}A${h},${h},0,1,0,0,${h}A${h},${h},0,1,0,0,${-h}Z`
  }

  const edge = arcsAlong(rim, start, end)

  return holeRounded === 0
    ? `M0,0L${from}${edge}Z`
    : `M${from}${edge}L${xy(onCircle(hole, end))}${arcsAlong(hole, end, start)}Z`
}

/**
 * Whether a slice of a pie around 0,0, out to `radius`, from the angle
 * `start` to `end`, in radians clockwise from 12 o'clock, is the whole of it:
 * past half the circle, with ends that meet to the hundredth of a px the
 * path takes. `slicePath` draws it as the circle.
 *
 * @internal
 */
export function wholeSlice(
  radius: number,
  start: number,
  end: number,
): boolean {
  return (
    end - start > Math.PI &&
    xy(onCircle(radius, start)) === xy(onCircle(radius, end))
  )
}

/**
 * The point `distance` from 0,0 along the middle of a slice from the angle
 * `start` to `end`, in radians clockwise from 12 o'clock, as `x,y` rounded as
 * the paths are: where the slice goes, moved out that far.
 *
 * @internal
 */
export function sliceMiddle(
  distance: number,
  start: number,
  end: number,
): string {
  return xy(onCircle(distance, (start + end) / 2))
}

// The arcs along a circle of `radius` around 0,0, from the angle `from` to
// `to`, clockwise where `to` comes after `from`: as many as it takes for none
// to span more than a quarter of the circle. The browser works an arc's
// center out from its ends, which the path rounds to the hundredth of a px:
// that moves an arc past half the circle by up to its radius, one of half
// the circle by a px or two, and a quarter by a hundredth of a px.
function arcsAlong(radius: number, from: number, to: number): string {
  const r = round(radius)
  const sweep = to >= from ? 1 : 0
  const count = Math.ceil(Math.abs(to - from) / (Math.PI / 2))
  const step = (to - from) / count

  return Array.from(
    { length: count },
    (_, piece) =>
      `A${r},${r},0,0,${sweep},${xy(onCircle(radius, from + step * (piece + 1)))}`,
  ).join('')
}

/**
 * The point at `angle` on a circle of `radius` around 0,0, in radians
 * clockwise from 12 o'clock, as a pie's slices go: the svg's y runs down.
 *
 * @internal
 */
export function onCircle(radius: number, angle: number): Point {
  return { x: radius * Math.sin(angle), y: -radius * Math.cos(angle) }
}

/**
 * Where the point `x`,`y` is around 0,0, as `onCircle` takes it: its angle in
 * radians clockwise from 12 o'clock, from 0 up to the whole circle, and its
 * distance.
 *
 * @internal
 */
export function polarOf(
  x: number,
  y: number,
): { readonly angle: number; readonly distance: number } {
  return {
    angle: (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI),
    distance: Math.hypot(x, y),
  }
}

// A point a line goes through, and where it's a curve, its slope there: how far
// it goes down for each px to the right.
type Knot = Point & { readonly slope?: number }

// The knots of a line through a run of points.
function knotsOf(run: readonly Point[], curve: LineCurve): readonly Knot[] {
  // Through two points, the curve is a straight line.
  if (curve === 'linear' || run.length < 3) return run

  const slopes = monotoneSlopes(run)

  return run.map(({ x, y }, index) => ({ x, y, slope: slopes[index] }))
}

// What shows of a line between the sides of the plot, cut right at them: in
// parts, where it leaves and comes back. It isn't left to a clip, as Chrome and
// Firefox draw the line of a curve that's many plots long straight, off its
// place by more than its width. And a line that's drawn in takes its time on
// the plot then, not on its way there.
function cutAtSides(
  knots: readonly Knot[],
  plot: PlotArea | undefined,
): ReadonlyArray<readonly Knot[]> {
  if (plot === undefined) return [knots]

  // To the hundredth of a px, as the path takes them: a knot right at a side
  // can miss it by the noise of floating point.
  const left = round(plot.left)
  const right = round(plot.left + plot.width)
  const keptX = ({ x }: Knot): number =>
    Math.min(right, Math.max(left, round(x)))
  const isOff = (knot: Knot): boolean => keptX(knot) !== round(knot.x)

  if (!knots.some(isOff)) return [knots]

  return knots.slice(1).reduce<Knot[][]>((parts, to, index) => {
    const from = knots[index]
    const start = isOff(from) ? knotAt(keptX(from), from, to) : from
    const end = isOff(to) ? knotAt(keptX(to), from, to) : to
    const isCut = start !== from || end !== to

    // All past a side, or but for its end: none of it shows.
    if (isCut && keptX(start) === keptX(end)) return parts

    const part = parts.at(-1)

    if (part?.at(-1) === from) {
      part.push(end)
    } else {
      parts.push([start, end])
    }

    return parts
  }, [])
}

// Where a line is at an `x` on its way from one knot to the next, which it
// takes at an even pace along x. On a curve, de Casteljau's algorithm gives its
// slope there too.
function knotAt(x: number, from: Knot, to: Knot): Knot {
  const share = (x - from.x) / (to.x - from.x)
  const between = (a: number, b: number): number => a + (b - a) * share
  const bend = bendBetween(from, to)

  if (bend === null) return { x, y: between(from.y, to.y) }

  const [leaving, arriving] = bend
  const middle = between(leaving.y, arriving.y)
  const before = between(between(from.y, leaving.y), middle)
  const after = between(middle, between(arriving.y, to.y))

  return {
    x,
    y: between(before, after),
    slope: (3 * (after - before)) / (to.x - from.x),
  }
}

// The two points that bend the cubic Bézier from one knot to the next, a third
// of the way from each, along its slope; null where the line is straight.
function bendBetween(from: Knot, to: Knot): readonly [Point, Point] | null {
  if (from.slope === undefined || to.slope === undefined) return null

  const third = (to.x - from.x) / 3

  return [
    { x: from.x + third, y: from.y + third * from.slope },
    { x: to.x - third, y: to.y - third * to.slope },
  ]
}

function pathThrough(knots: readonly Knot[]): string {
  return knots
    .map((knot, index) => {
      if (index === 0) return `M${xy(knot)}`

      const bend = bendBetween(knots[index - 1], knot)

      return bend === null
        ? `L${xy(knot)}`
        : `C${[...bend, knot].map(xy).join(' ')}`
    })
    .join('')
}

// The stretches of points between the nulls.
function runsOf<T extends Point>(points: ReadonlyArray<T | null>): T[][] {
  const runs: T[][] = [[]]

  for (const point of points) {
    if (point) {
      runs[runs.length - 1].push(point)
    } else if (runs[runs.length - 1].length > 0) {
      runs.push([])
    }
  }

  return runs.filter((run) => run.length > 0)
}

/*
 * The slopes at the points of a smooth curve through them that keeps to the
 * data: between two points it goes neither above nor below them, so it makes
 * up no peaks, and it's flat where the data turns. Steffen's method ("A Simple
 * Method for Monotonic Interpolation in One Dimension", 1990), as d3-shape's
 * curveMonotoneX draws it: a cubic Bézier per segment, with the tangent at
 * each point at most twice as steep as the gentler segment beside it.
 */
function monotoneSlopes(points: readonly Point[]): readonly number[] {
  const last = points.length - 1
  const slopes: number[] = []

  for (let i = 0; i < last; i++) {
    const dx = points[i + 1].x - points[i].x

    slopes.push(dx === 0 ? 0 : (points[i + 1].y - points[i].y) / dx)
  }

  const tangents = new Array<number>(points.length).fill(0)

  for (let i = 1; i < last; i++) {
    const h0 = points[i].x - points[i - 1].x
    const h1 = points[i + 1].x - points[i].x
    const s0 = slopes[i - 1]
    const s1 = slopes[i]
    const p = (s0 * h1 + s1 * h0) / (h0 + h1)
    const sign = Math.sign(s0) + Math.sign(s1)

    // The sign is zero where the slopes have opposite signs: the curve is
    // flat where the data turns.
    tangents[i] =
      sign * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0
  }

  // At the two ends, the tangent that leaves the curve unbent there.
  tangents[0] = (3 * slopes[0] - tangents[1]) / 2
  tangents[last] = (3 * slopes[last - 1] - tangents[last - 1]) / 2

  return tangents
}

// Hundredths of a px are as fine as a screen shows, and keep paths short.
function xy(point: Point): string {
  return `${round(point.x)},${round(point.y)}`
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}
