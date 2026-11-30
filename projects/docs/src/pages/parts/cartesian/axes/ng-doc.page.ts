import { type NgDocPage } from '@ng-doc/core'

import Cartesian from '../ng-doc.category'
import { AxesNoneDemo } from './demos/axes-none-demo'
import { AxesTicksDemo } from './demos/axes-ticks-demo'

const AxesPage: NgDocPage = {
  title: 'Axes',
  mdFile: './index.md',
  category: Cartesian,
  order: 1,
  demos: { AxesTicksDemo, AxesNoneDemo },
}

export default AxesPage
