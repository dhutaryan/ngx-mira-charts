import { type NgDocPage } from '@ng-doc/core'

import { SizingContainerDemo } from './demos/sizing-container-demo'
import { SizingFixedDemo } from './demos/sizing-fixed-demo'

const SizingPage: NgDocPage = {
  title: 'Sizing',
  mdFile: './index.md',
  order: 5,
  demos: { SizingContainerDemo, SizingFixedDemo },
}

export default SizingPage
