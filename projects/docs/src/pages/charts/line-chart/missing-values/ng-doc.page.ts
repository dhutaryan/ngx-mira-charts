import { type NgDocPage } from '@ng-doc/core'

import LineChart from '../ng-doc.category'
import { LineGapsDemo } from './demos/line-gaps-demo'

const LineMissingValuesPage: NgDocPage = {
  title: 'Missing values',
  mdFile: './index.md',
  category: LineChart,
  order: 4,
  demos: { LineGapsDemo },
}

export default LineMissingValuesPage
