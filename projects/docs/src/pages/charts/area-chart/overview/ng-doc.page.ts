import { type NgDocPage } from '@ng-doc/core'

import AreaChart from '../ng-doc.category'
import { AreaBelowZeroDemo } from './demos/area-below-zero-demo'
import { AreaChartDemo } from './demos/area-chart-demo'
import { AreaWithLineDemo } from './demos/area-with-line-demo'

const AreaChartOverviewPage: NgDocPage = {
  title: 'Overview',
  mdFile: './index.md',
  category: AreaChart,
  order: 1,
  demos: { AreaChartDemo, AreaWithLineDemo, AreaBelowZeroDemo },
}

export default AreaChartOverviewPage
