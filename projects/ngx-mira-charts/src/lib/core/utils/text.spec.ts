import { cutToWidth, textStyleOf, textWidthIn } from './text'

// Each character 10px wide.
function tenEach(text: string): number {
  return text.length * 10
}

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
  it('gives the font, with its style, weight, size and families, and the room between letters of an element, as the page styles it', () => {
    const element = document.createElement('span')

    element.style.font = 'italic 700 14px serif'
    element.style.letterSpacing = '2px'
    document.body.append(element)

    try {
      expect(textStyleOf(element)).toEqual({
        font: 'italic 700 14px serif',
        letterSpacing: '2px',
      })
    } finally {
      element.remove()
    }
  })
})

describe('textWidthIn', () => {
  const monospace = { font: 'normal 400 12px monospace', letterSpacing: '0px' }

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
    })!

    expect(large('Car')).toBeCloseTo(2 * small('Car'), 5)
    expect(small('Car')).toBeCloseTo(large('Car') / 2, 5)
  })

  it('leaves the room between letters the style gives, after each', () => {
    const plain = textWidthIn(monospace)!
    const spaced = textWidthIn({ ...monospace, letterSpacing: '2px' })!

    expect(spaced('Car')).toBeCloseTo(plain('Car') + 3 * 2, 3)
  })

  it('gives nothing to measure with where the page can make no canvas, as a test DOM cannot', () => {
    spyOn(HTMLCanvasElement.prototype, 'getContext').and.returnValue(null)

    expect(textWidthIn(monospace)).toBeNull()
  })
})
