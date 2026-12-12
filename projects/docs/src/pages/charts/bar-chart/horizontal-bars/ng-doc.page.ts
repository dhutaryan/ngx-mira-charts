import { type NgDocPage } from '@ng-doc/core'

import BarChart from '../ng-doc.category'
import { BarHorizontalBelowZeroDemo } from './demos/bar-horizontal-below-zero-demo'
import { BarHorizontalDemo } from './demos/bar-horizontal-demo'
import { BarHorizontalGroupedDemo } from './demos/bar-horizontal-grouped-demo'
import { BarHorizontalLongDemo } from './demos/bar-horizontal-long-demo'
import { BarHorizontalTurnDemo } from './demos/bar-horizontal-turn-demo'

const HorizontalBarsPage: NgDocPage = {
  title: 'Horizontal bars',
  mdFile: './index.md',
  category: BarChart,
  order: 4,
  demos: {
    BarHorizontalDemo,
    BarHorizontalLongDemo,
    BarHorizontalGroupedDemo,
    BarHorizontalBelowZeroDemo,
    BarHorizontalTurnDemo,
  },
}

export default HorizontalBarsPage
