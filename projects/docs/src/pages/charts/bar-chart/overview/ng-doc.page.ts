import { type NgDocPage } from '@ng-doc/core'

import BarChart from '../ng-doc.category'
import { BarBelowZeroDemo } from './demos/bar-below-zero-demo'
import { BarChartDemo } from './demos/bar-chart-demo'

const BarChartOverviewPage: NgDocPage = {
  title: 'Overview',
  mdFile: './index.md',
  category: BarChart,
  order: 1,
  demos: { BarChartDemo, BarBelowZeroDemo },
}

export default BarChartOverviewPage
