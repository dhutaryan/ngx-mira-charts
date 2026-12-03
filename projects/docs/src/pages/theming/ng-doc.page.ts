import { type NgDocPage } from '@ng-doc/core'

import { ThemingCardDemo } from './demos/theming-card-demo'
import { ThemingPaletteDemo } from './demos/theming-palette-demo'
import { ThemingSchemeDemo } from './demos/theming-scheme-demo'

const ThemingPage: NgDocPage = {
  title: 'Theming',
  mdFile: './index.md',
  order: 6,
  demos: { ThemingCardDemo, ThemingSchemeDemo, ThemingPaletteDemo },
}

export default ThemingPage
