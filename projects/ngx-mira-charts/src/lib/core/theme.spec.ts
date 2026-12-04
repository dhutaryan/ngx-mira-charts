import { CHART_THEME } from './theme'

// The custom properties a block of the theme sets, by name.
function propertiesOf(block: string): Map<string, string> {
  return new Map(
    Array.from(
      block.matchAll(/(--_mira-[\w-]+):\s*([^;]+);/g),
      ([, name, value]): [string, string] => [name, value.trim()],
    ),
  )
}

// The specs run in a browser with light-dark(), which never reads the colors
// for the browsers without it: they're read here, as the theme's text.
describe('CHART_THEME', () => {
  it('gives browsers without light-dark() the light colors', () => {
    const [plain, supported] = CHART_THEME.split('@supports')
    const fallbacks = propertiesOf(plain)
    // Each property with a light and a dark color, and its light one.
    const lights = Array.from(propertiesOf(supported)).flatMap(
      ([name, value]) => {
        const match =
          /^var\((--mira-[\w-]+), light-dark\(([^,]+), [^)]+\)\)$/.exec(value)

        return match ? [[name, `var(${match[1]}, ${match[2]})`]] : []
      },
    )

    // The axes, the grid, the cursor, and the palette's eight.
    expect(lights.length).toBe(11)

    for (const [name, light] of lights) {
      expect(fallbacks.get(name)).withContext(name).toBe(light)
    }
  })

  it("takes how long the series move from the app's --mira-animation-duration, 500ms unless set", () => {
    const [plain] = CHART_THEME.split('@supports')

    expect(propertiesOf(plain).get('--_mira-animation-duration')).toBe(
      'var(--mira-animation-duration, 500ms)',
    )
  })

  // A browser can't be made to ask for reduced motion from a spec.
  it('makes it 0s for a reader who asks for reduced motion, whatever the app sets', () => {
    const [before, reduced] = CHART_THEME.split(
      '@media (prefers-reduced-motion: reduce)',
    )

    expect(propertiesOf(reduced).get('--_mira-animation-duration')).toBe('0s')
    // After every block that sets it, so it goes before them.
    expect(propertiesOf(before).has('--_mira-animation-duration')).toBeTrue()
    expect(reduced).not.toContain('@supports')
  })
})
