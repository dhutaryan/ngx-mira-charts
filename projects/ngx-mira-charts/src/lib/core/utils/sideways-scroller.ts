/**
 * Whether something around `element` scrolls sideways, as a finger drags what's
 * in it: a box with more in it than it shows across, or the page itself, which
 * does as it's zoomed in too. A box that only cuts off what's past its edge
 * doesn't.
 *
 * @internal
 */
export function inSidewaysScroller(element: Element): boolean {
  const box = boxAround(element)

  return box !== null && (scrollsSideways(box) || inSidewaysScroller(box))
}

// What's around an element as the page is laid out: out of a slot it's put in,
// and out of a shadow root it's at the top of. Around one that's fixed in the
// window, as a dialog is, there's only the page, whatever it's written in.
function boxAround(element: Element): Element | null {
  const root = element.getRootNode()

  if (getComputedStyle(element).position === 'fixed') {
    return element.ownerDocument.documentElement
  }

  return (
    element.assignedSlot ??
    element.parentElement ??
    (root instanceof ShadowRoot ? root.host : null)
  )
}

function scrollsSideways(box: Element): boolean {
  const { documentElement: page, body } = box.ownerDocument

  if (box === page) return pageScrollsSideways(box.ownerDocument)

  // The page has the body's overflow for its own, and the body doesn't scroll.
  if (box === body && overflowOf(page) === 'visible') return false

  return hidesPart(box) && ['auto', 'scroll'].includes(overflowOf(box))
}

// The page scrolls unless it's told not to, by its own overflow or, where it
// has none, by its body's. Zoomed in, it moves about in its window either way.
function pageScrollsSideways({
  documentElement: page,
  body,
  defaultView: view,
}: Document): boolean {
  const own = overflowOf(page)
  const overflow = own === 'visible' ? overflowOf(body) : own
  const zoom = view?.visualViewport?.scale ?? 1

  return zoom > 1 || (hidesPart(page) && !['hidden', 'clip'].includes(overflow))
}

function hidesPart(box: Element): boolean {
  return box.scrollWidth > box.clientWidth
}

function overflowOf(box: Element): string {
  return getComputedStyle(box).overflowX
}
