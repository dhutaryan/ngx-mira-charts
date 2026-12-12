/**
 * How an element's text is drawn, as a canvas takes it: its font, with its
 * style, its weight, its size and its families, and the room between its
 * letters.
 *
 * @internal
 */
export type TextStyle = {
  readonly font: string
  readonly letterSpacing: string
}

/**
 * How the page draws an element's text.
 *
 * @internal
 */
export function textStyleOf(element: Element): TextStyle {
  const { fontStyle, fontWeight, fontSize, fontFamily, letterSpacing } =
    getComputedStyle(element)

  return {
    font: `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`,
    letterSpacing,
  }
}

/**
 * Measures text drawn in `style`: the width in px a line of it takes, as a
 * canvas lays it out, with the room between its letters where the canvas can
 * leave it. In the browser only; null where the page can't make a canvas to
 * measure with, as a test's jsdom can't.
 *
 * @internal
 */
export function textWidthIn({
  font,
  letterSpacing,
}: TextStyle): ((text: string) => number) | null {
  // A canvas of its own, which draws nothing and never goes on the page.
  const context = document.createElement('canvas').getContext('2d')

  if (context === null) return null

  context.font = font

  if ('letterSpacing' in context) context.letterSpacing = letterSpacing

  return (text) => context.measureText(text).width
}

/**
 * `text` cut short to fit `room` px, as `measure` measures it: as it is
 * where it fits, else its longest start that fits with an ellipsis after it,
 * without the spaces at its end, an ellipsis alone where no start fits, and
 * nothing where not even that does. It's cut between the characters a reader
 * sees, never within an emoji, a flag or a letter with its accents.
 *
 * @internal
 */
export function cutToWidth(
  text: string,
  room: number,
  measure: (text: string) => number,
): string {
  if (measure(text) <= room) return text

  const characters = Array.from(
    new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text),
    ({ segment }) => segment,
  )
  // Its first `count` characters, and an ellipsis after them.
  const start = (count: number): string =>
    `${characters.slice(0, count).join('').trimEnd()}…`
  const fits = (count: number): boolean => measure(start(count)) <= room

  if (!fits(0)) return ''

  // A longer start is never narrower: the longest that fits is found by
  // halves, from none to all but the last character.
  return start(longestFitting(0, characters.length - 1, fits))
}

// The highest count from `low` to `high` that fits, where `low` fits, and
// every count under one that fits fits too: halves the stretch where it lies
// until a single count is left.
function longestFitting(
  low: number,
  high: number,
  fits: (count: number) => boolean,
): number {
  if (low >= high) return low

  const middle = Math.ceil((low + high) / 2)

  return fits(middle)
    ? longestFitting(middle, high, fits)
    : longestFitting(low, middle - 1, fits)
}
