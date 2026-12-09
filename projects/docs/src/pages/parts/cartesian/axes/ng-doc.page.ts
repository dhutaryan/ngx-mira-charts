import { type NgDocPage } from '@ng-doc/core'

import Cartesian from '../ng-doc.category'
import { AxesDatesDemo } from './demos/axes-dates-demo'
import { AxesNoneDemo } from './demos/axes-none-demo'
import { AxesNumberDemo } from './demos/axes-number-demo'
import { AxesTicksDemo } from './demos/axes-ticks-demo'

const AxesPage: NgDocPage = {
  title: 'Axes',
  mdFile: './index.md',
  category: Cartesian,
  order: 1,
  demos: { AxesTicksDemo, AxesNumberDemo, AxesDatesDemo, AxesNoneDemo },
}

export default AxesPage
