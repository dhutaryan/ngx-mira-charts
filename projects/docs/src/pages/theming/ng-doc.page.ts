import { type NgDocPage } from '@ng-doc/core'

import { ThemingCardDemo } from './demos/theming-card-demo'
import { ThemingSchemeDemo } from './demos/theming-scheme-demo'

const ThemingPage: NgDocPage = {
  title: 'Theming',
  mdFile: './index.md',
  order: 6,
  demos: { ThemingCardDemo, ThemingSchemeDemo },
}

export default ThemingPage
