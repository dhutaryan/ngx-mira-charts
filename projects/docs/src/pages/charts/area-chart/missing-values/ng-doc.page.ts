import { type NgDocPage } from '@ng-doc/core'

import AreaChart from '../ng-doc.category'
import { AreaGapsDemo } from './demos/area-gaps-demo'

const AreaMissingValuesPage: NgDocPage = {
  title: 'Missing values',
  mdFile: './index.md',
  category: AreaChart,
  order: 3,
  demos: { AreaGapsDemo },
}

export default AreaMissingValuesPage
