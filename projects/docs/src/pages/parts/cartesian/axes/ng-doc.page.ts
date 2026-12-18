import { type NgDocPage } from '@ng-doc/core'

import Cartesian from '../ng-doc.category'
import { AxesDatesDemo } from './demos/axes-dates-demo'
import { AxesFitDemo } from './demos/axes-fit-demo'
import { AxesFormatsDemo } from './demos/axes-formats-demo'
import { AxesNoneDemo } from './demos/axes-none-demo'
import { AxesNumberDemo } from './demos/axes-number-demo'
import { AxesRangeDemo } from './demos/axes-range-demo'
import { AxesRightDemo } from './demos/axes-right-demo'
import { AxesTicksDemo } from './demos/axes-ticks-demo'
import { AxesWindowDemo } from './demos/axes-window-demo'
import { AxesWithoutZeroDemo } from './demos/axes-without-zero-demo'
import { AxesZeroDemo } from './demos/axes-zero-demo'

const AxesPage: NgDocPage = {
  title: 'Axes',
  mdFile: './index.md',
  category: Cartesian,
  order: 1,
  demos: {
    AxesTicksDemo,
    AxesNumberDemo,
    AxesDatesDemo,
    AxesFormatsDemo,
    AxesFitDemo,
    AxesRangeDemo,
    AxesWithoutZeroDemo,
    AxesWindowDemo,
    AxesRightDemo,
    AxesZeroDemo,
    AxesNoneDemo,
  },
}

export default AxesPage
