import { cutToWidth, sameTextStyle, textStyleOf, textWidthIn } from './text'

// Each character 10px wide.
function tenEach(text: string): number {
  return text.length * 10
}

describe('sameTextStyle', () => {
  const style = {
    font: 'normal 400 12px Inter',
    letterSpacing: 'normal',
    wordSpacing: '0px',
    textTransform: 'none',
    size: 12,
  }

  it('compares the fonts, the room between the letters and the words, and the case', () => {
    expect(sameTextStyle(style, { ...style })).toBeTrue()
    expect(
      sameTextStyle(style, { ...style, font: 'normal 700 12px Inter' }),
    ).toBeFalse()
    expect(sameTextStyle(style, { ...style, letterSpacing: '1px' })).toBeFalse()
    expect(sameTextStyle(style, { ...style, wordSpacing: '4px' })).toBeFalse()
    expect(
      sameTextStyle(style, { ...style, textTransform: 'uppercase' }),
    ).toBeFalse()
  })

  it('tells a style from none, and finds none and none the same', () => {
    expect(sameTextStyle(style, null)).toBeFalse()
    expect(sameTextStyle(null, style)).toBeFalse()
    expect(sameTextStyle(null, null)).toBeTrue()
  })
})

describe('cutToWidth', () => {
  it('keeps text that fits as it is', () => {
    expect(cutToWidth('Heat pump', 90, tenEach)).toBe('Heat pump')
  })

  it('cuts text to its longest start that fits with an ellipsis, without the spaces at its end', () => {
    // "Heat p…" would take 70.
    expect(cutToWidth('Heat pump', 60, tenEach)).toBe('Heat…')
    expect(cutToWidth('Heat pump', 70, tenEach)).toBe('Heat p…')
  })

  it('gives an ellipsis alone where no start fits, and nothing where not even that does', () => {
    expect(cutToWidth('Heat pump', 15, tenEach)).toBe('…')
    expect(cutToWidth('Heat pump', 5, tenEach)).toBe('')
  })

  it('keeps empty text as it is', () => {
    expect(cutToWidth('', 0, tenEach)).toBe('')
  })

  it('never cuts within an emoji or a flag', () => {
    // An emoji is two of JavaScript's characters, and a flag four.
    expect(cutToWidth('Car 🚗🚗x', 80, tenEach)).toBe('Car 🚗…')
    expect(cutToWidth('Flag 🇳🇱🇳🇱x', 120, tenEach)).toBe('Flag 🇳🇱…')
  })

  it('finds the cut of a long text in a few measures', () => {
    let measures = 0
    const counting = (text: string): number => {
      measures++

      return tenEach(text)
    }

    expect(cutToWidth('a'.repeat(1000), 105, counting)).toBe(
      `${'a'.repeat(9)}…`,
    )
    expect(measures).toBeLessThan(20)
  })
})

describe('textStyleOf', () => {
  it('gives the font, with its style, weight, size and families, the room between letters and words, the case, and the size of the font of an element, as the page styles it', () => {
    const element = document.createElement('span')

    element.style.font = 'italic 700 14px serif'
    element.style.letterSpacing = '2px'
    element.style.wordSpacing = '6px'
    element.style.textTransform = 'uppercase'
    document.body.append(element)

    try {
      expect(textStyleOf(element)).toEqual({
        font: 'italic 700 14px serif',
        letterSpacing: '2px',
        wordSpacing: '6px',
        textTransform: 'uppercase',
        size: 14,
      })
    } finally {
      element.remove()
    }
  })
})

describe('textWidthIn', () => {
  const monospace = {
    font: 'normal 400 12px monospace',
    letterSpacing: '0px',
    wordSpacing: '0px',
    textTransform: 'none',
    size: 12,
  }

  // How a canvas measures `text` in `font`, as it is.
  function canvasWidth(text: string, font = 'normal 400 12px serif'): number {
    const context = document.createElement('canvas').getContext('2d')!

    context.font = font

    return context.measureText(text).width
  }

  it('measures text as a canvas lays it out in the font', () => {
    const context = document.createElement('canvas').getContext('2d')!

    context.font = monospace.font

    expect(textWidthIn(monospace)!('Heat pump')).toBe(
      context.measureText('Heat pump').width,
    )
  })

  it('measures in the font it is given, whatever another measure took', () => {
    const small = textWidthIn(monospace)!
    const large = textWidthIn({
      ...monospace,
      font: 'normal 400 24px monospace',
      size: 24,
    })!

    expect(large('Car')).toBeCloseTo(2 * small('Car'), 5)
    expect(small('Car')).toBeCloseTo(large('Car') / 2, 5)
  })

  it('leaves the room between letters the style gives, after each', () => {
    const plain = textWidthIn(monospace)!
    const spaced = textWidthIn({ ...monospace, letterSpacing: '2px' })!

    expect(spaced('Car')).toBeCloseTo(plain('Car') + 3 * 2, 3)
  })

  it('measures text in the case the page writes it in', () => {
    // A font whose capitals are wider than its small letters.
    const serif = { ...monospace, font: 'normal 400 12px serif' }
    const width = (textTransform: string, text: string): number =>
      textWidthIn({ ...serif, textTransform })!(text)

    expect(width('uppercase', 'heat pump')).toBe(canvasWidth('HEAT PUMP'))
    expect(width('lowercase', 'HEAT PUMP')).toBe(canvasWidth('heat pump'))
    expect(width('capitalize', 'heat pump')).toBe(canvasWidth('Heat Pump'))
    expect(width('none', 'heat pump')).toBe(canvasWidth('heat pump'))
  })

  it('leaves the room between words the style gives, at each space', () => {
    const plain = textWidthIn(monospace)!
    const spaced = textWidthIn({ ...monospace, wordSpacing: '6px' })!

    expect(spaced('Heat pump on')).toBeCloseTo(plain('Heat pump on') + 2 * 6, 3)
  })

  it('leaves the room between letters and words by hand where the canvas cannot, as in Safari', () => {
    // A canvas with neither letterSpacing nor wordSpacing, each letter 7px.
    spyOn(HTMLCanvasElement.prototype, 'getContext').and.returnValue({
      font: '',
      measureText: (text: string) => ({ width: text.length * 7 }),
    } as unknown as CanvasRenderingContext2D)

    const measure = textWidthIn({
      ...monospace,
      letterSpacing: '2px',
      wordSpacing: '6px',
    })!

    // 8 characters, 7px and 2px after each, and a space 6px wider.
    expect(measure('Car park')).toBe(8 * 7 + 8 * 2 + 6)
    // A space that doesn't break counts as one too.
    expect(measure('Car\u00A0park')).toBe(8 * 7 + 8 * 2 + 6)
    // An emoji is two of JavaScript's characters, but one to the reader.
    expect(measure('🚗')).toBe(2 * 7 + 2)
  })

  it('gives nothing to measure with where the page can make no canvas, as a test DOM cannot', () => {
    spyOn(HTMLCanvasElement.prototype, 'getContext').and.returnValue(null)

    expect(textWidthIn(monospace)).toBeNull()
  })
})
