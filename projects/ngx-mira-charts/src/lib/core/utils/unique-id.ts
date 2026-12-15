// Sets the ids this copy of the library makes apart from any others on the
// page: those of another copy, and those the server wrote into it, which stay
// until the browser takes their part of the page over. Made along with the
// first id, as some servers have no random numbers before a request comes.
let copy: string | undefined
let ids = 0

/**
 * An id for a part of a chart's svg that its shapes refer to, as a clip or a
 * gradient. An id is the page's, not its svg's, so each has to be one no other
 * has: a shape would be cut, or painted, by another chart's.
 *
 * @internal
 */
export function uniqueId(name: string): string {
  copy ??= Math.random().toString(36).slice(2, 8)

  return `mira-${name}-${copy}-${ids++}`
}
