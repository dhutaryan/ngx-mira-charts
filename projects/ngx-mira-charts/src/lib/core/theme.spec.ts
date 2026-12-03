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
})
