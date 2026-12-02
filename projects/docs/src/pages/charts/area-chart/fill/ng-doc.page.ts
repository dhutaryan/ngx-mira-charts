import { type NgDocPage } from '@ng-doc/core'

import AreaChart from '../ng-doc.category'
import { AreaGradientDemo } from './demos/area-gradient-demo'
import { AreaOwnGradientDemo } from './demos/area-own-gradient-demo'

const AreaFillPage: NgDocPage = {
  title: 'Fill',
  mdFile: './index.md',
  category: AreaChart,
  order: 2,
  demos: { AreaGradientDemo, AreaOwnGradientDemo },
}

export default AreaFillPage
