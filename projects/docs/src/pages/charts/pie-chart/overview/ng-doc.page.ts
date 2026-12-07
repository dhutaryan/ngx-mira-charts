import { type NgDocPage } from '@ng-doc/core'

import PieChart from '../ng-doc.category'
import { PieChartDemo } from './demos/pie-chart-demo'
import { PieOwnColorsDemo } from './demos/pie-own-colors-demo'

const PieChartOverviewPage: NgDocPage = {
  title: 'Overview',
  mdFile: './index.md',
  category: PieChart,
  order: 1,
  demos: { PieChartDemo, PieOwnColorsDemo },
}

export default PieChartOverviewPage
