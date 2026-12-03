import { type NgDocPage } from '@ng-doc/core'

import AreaChart from '../ng-doc.category'
import { AreaGapsDemo } from './demos/area-gaps-demo'
import { AreaStackedGapsDemo } from './demos/area-stacked-gaps-demo'

const AreaMissingValuesPage: NgDocPage = {
  title: 'Missing values',
  mdFile: './index.md',
  category: AreaChart,
  order: 4,
  demos: { AreaGapsDemo, AreaStackedGapsDemo },
}

export default AreaMissingValuesPage
