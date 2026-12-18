/**
 * How an element's text is drawn, as a canvas takes it: its font, with its
 * style, its weight, its size and its families, the room between its letters
 * and between its words, and the case the page writes it in, its CSS
 * `text-transform`; and the size of its font in px, the height of a line.
 *
 * @internal
 */
export type TextStyle = {
  readonly font: string
  readonly letterSpacing: string
  readonly wordSpacing: string
  readonly textTransform: string
  readonly size: number
}

// How the page writes a text in each `text-transform` it can: in capitals, in
// small letters, or each word with a capital.
const TRANSFORMS: Readonly<Record<string, (text: string) => string>> = {
  uppercase: (text) => text.toUpperCase(),
  lowercase: (text) => text.toLowerCase(),
  capitalize: (text) =>
    text.replace(
      /(^|\s)(\S)/gu,
      (_, before: string, letter: string) => before + letter.toUpperCase(),
    ),
}

/**
 * How the page draws an element's text.
 *
 * @internal
 */
export function textStyleOf(element: Element): TextStyle {
  const {
    fontStyle,
    fontWeight,
    fontSize,
    fontFamily,
    letterSpacing,
    wordSpacing,
    textTransform,
  } = getComputedStyle(element)

  return {
    font: `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`,
    letterSpacing,
    wordSpacing,
    textTransform,
    size: parseFloat(fontSize),
  }
}

/**
 * Whether two styles draw text alike, or there's none yet in either place.
 * Their fonts carry their sizes too.
 *
 * @internal
 */
export function sameTextStyle(
  a: TextStyle | null,
  b: TextStyle | null,
): boolean {
  return (
    a?.font === b?.font &&
    a?.letterSpacing === b?.letterSpacing &&
    a?.wordSpacing === b?.wordSpacing &&
    a?.textTransform === b?.textTransform
  )
}

/**
 * Measures text drawn in `style`: the width in px a line of it takes, as a
 * canvas lays it out, in the case the page writes it in, with the room
 * between its letters and between its words. In the browser only; null where
 * the page can't make a canvas to measure with, as a test's jsdom can't.
 *
 * @internal
 */
export function textWidthIn({
  font,
  letterSpacing,
  wordSpacing,
  textTransform,
}: TextStyle): ((text: string) => number) | null {
  // A canvas of its own, which draws nothing and never goes on the page.
  const context = document.createElement('canvas').getContext('2d')

  if (context === null) return null

  context.font = font

  const letterRoom = roomByHand(context, 'letterSpacing', letterSpacing)
  const wordRoom = roomByHand(context, 'wordSpacing', wordSpacing)
  const transform = TRANSFORMS[textTransform] ?? ((text: string) => text)

  return (text) => {
    const drawn = transform(text)

    return (
      context.measureText(drawn).width +
      letterRoom * charactersOf(drawn).length +
      wordRoom * (drawn.match(/[ \u00A0]/g)?.length ?? 0)
    )
  }
}

// The room in px to add by hand for a spacing a canvas can't leave itself,
// as Safari's can't: after each character, or at each space. None where the
// canvas can, once it's given it.
function roomByHand(
  context: CanvasRenderingContext2D,
  property: 'letterSpacing' | 'wordSpacing',
  spacing: string,
): number {
  if (!(property in context)) return parseFloat(spacing) || 0

  context[property] = spacing

  return 0
}

// The characters of a text as a reader sees them: an emoji, a flag or a
// letter with its accents is one.
function charactersOf(text: string): string[] {
  return Array.from(
    new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text),
    ({ segment }) => segment,
  )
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

  const characters = charactersOf(text)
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
