import { type NgDocPage } from '@ng-doc/core'

import AreaChart from '../ng-doc.category'
import { AreaStackedBelowZeroDemo } from './demos/area-stacked-below-zero-demo'
import { AreaStackedDemo } from './demos/area-stacked-demo'

const StackedAreasPage: NgDocPage = {
  title: 'Stacked areas',
  mdFile: './index.md',
  category: AreaChart,
  order: 3,
  demos: { AreaStackedDemo, AreaStackedBelowZeroDemo },
}

export default StackedAreasPage
