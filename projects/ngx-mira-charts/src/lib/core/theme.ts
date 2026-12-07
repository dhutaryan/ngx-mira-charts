/**
 * Styles every chart takes: the colors its layers draw with, for a light page
 * and a dark one. The layers read the `--_mira-*` properties set here; an app
 * sets the `--mira-*` ones (see `MiraCartesianChart`).
 *
 * The palette's eight colors go to the series without a color of their own,
 * each with a step of its own for the dark. Next to each other, in this
 * order, they stay apart for readers who can't tell red from green too.
 *
 * Browsers without `light-dark()` (Chrome before 123, Firefox before 120,
 * Safari before 17.5) take the light colors.
 *
 * How long the series take to move to new values is the app's
 * `--mira-animation-duration`, 500ms unless set, and 0s for a reader who
 * asks for reduced motion, whatever the app sets.
 *
 * @internal
 */
export const CHART_THEME = `
  :host {
    --_mira-axis-color: var(--mira-axis-color, #666);
    --_mira-grid-color: var(--mira-grid-color, #ccc);
    --_mira-background: var(--mira-background, #fff);
    --_mira-cursor-color: var(--mira-cursor-color, #999);
    --_mira-palette-color-1: var(--mira-palette-color-1, #257de0);
    --_mira-palette-color-2: var(--mira-palette-color-2, #f47230);
    --_mira-palette-color-3: var(--mira-palette-color-3, #00b894);
    --_mira-palette-color-4: var(--mira-palette-color-4, #f2a600);
    --_mira-palette-color-5: var(--mira-palette-color-5, #ee7fac);
    --_mira-palette-color-6: var(--mira-palette-color-6, #008a17);
    --_mira-palette-color-7: var(--mira-palette-color-7, #6a4ce2);
    --_mira-palette-color-8: var(--mira-palette-color-8, #ec4647);
    --_mira-animation-duration: var(--mira-animation-duration, 500ms);
  }

  @supports (color: light-dark(#000, #fff)) {
    :host {
      --_mira-axis-color: var(--mira-axis-color, light-dark(#666, #999));
      --_mira-grid-color: var(--mira-grid-color, light-dark(#ccc, #333));
      --_mira-background: var(--mira-background, Canvas);
      --_mira-cursor-color: var(--mira-cursor-color, light-dark(#999, #666));
      --_mira-palette-color-1: var(--mira-palette-color-1, light-dark(#257de0, #338ced));
      --_mira-palette-color-2: var(--mira-palette-color-2, light-dark(#f47230, #e76624));
      --_mira-palette-color-3: var(--mira-palette-color-3, light-dark(#00b894, #00a888));
      --_mira-palette-color-4: var(--mira-palette-color-4, light-dark(#f2a600, #d28e05));
      --_mira-palette-color-5: var(--mira-palette-color-5, light-dark(#ee7fac, #e24d8b));
      --_mira-palette-color-6: var(--mira-palette-color-6, light-dark(#008a17, #0aac23));
      --_mira-palette-color-7: var(--mira-palette-color-7, light-dark(#6a4ce2, #9887ef));
      --_mira-palette-color-8: var(--mira-palette-color-8, light-dark(#ec4647, #eb6263));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :host {
      --_mira-animation-duration: 0s;
    }
  }
`

// How many colors the theme's palette has.
const PALETTE_SIZE = 8

/**
 * The palette's color at `slot`, from 0, as a CSS value. The first eight are
 * the theme's, which an app sets with `--mira-palette-color-1` to `-8`. Past
 * them, a slot takes the app's `--mira-palette-color-9` and on where it sets
 * them, and where it doesn't, the theme's colors come round again: the ninth
 * is the first.
 *
 * @internal
 */
export function paletteColor(slot: number): string {
  const theme = `var(--_mira-palette-color-${(slot % PALETTE_SIZE) + 1})`

  return slot < PALETTE_SIZE
    ? theme
    : `var(--mira-palette-color-${slot + 1}, ${theme})`
}

/**
 * The palette's color of each slot, by the key it's the slot of: a series in
 * a chart with an x and a y axis, a name in a pie chart.
 *
 * @internal
 */
export function paletteColors<K>(
  slots: ReadonlyMap<K, number>,
): ReadonlyMap<K, string> {
  return new Map(Array.from(slots, ([key, slot]) => [key, paletteColor(slot)]))
}
