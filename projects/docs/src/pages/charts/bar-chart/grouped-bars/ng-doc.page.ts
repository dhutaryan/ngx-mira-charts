import { type NgDocPage } from '@ng-doc/core'

import BarChart from '../ng-doc.category'
import { BarGroupedDemo } from './demos/bar-grouped-demo'

const GroupedBarsPage: NgDocPage = {
  title: 'Grouped bars',
  mdFile: './index.md',
  category: BarChart,
  order: 2,
  demos: { BarGroupedDemo },
}

export default GroupedBarsPage
