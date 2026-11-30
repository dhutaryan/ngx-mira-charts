import { type NgDocPage } from '@ng-doc/core'

import LineChart from '../ng-doc.category'
import { LineBelowZeroDemo } from './demos/line-below-zero-demo'
import { LineChartDemo } from './demos/line-chart-demo'

const LineChartOverviewPage: NgDocPage = {
  title: 'Overview',
  mdFile: './index.md',
  category: LineChart,
  order: 1,
  demos: { LineChartDemo, LineBelowZeroDemo },
}

export default LineChartOverviewPage
