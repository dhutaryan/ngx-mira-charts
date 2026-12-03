import { type NgDocPage } from '@ng-doc/core'

import BarChart from '../ng-doc.category'
import { BarGapsDemo } from './demos/bar-gaps-demo'

const BarMissingValuesPage: NgDocPage = {
  title: 'Missing values',
  mdFile: './index.md',
  category: BarChart,
  order: 4,
  demos: { BarGapsDemo },
}

export default BarMissingValuesPage
