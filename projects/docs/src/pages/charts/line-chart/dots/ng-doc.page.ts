import { type NgDocPage } from '@ng-doc/core'

import LineChart from '../ng-doc.category'
import { LineDotsDemo } from './demos/line-dots-demo'

const LineDotsPage: NgDocPage = {
  title: 'Dots',
  mdFile: './index.md',
  category: LineChart,
  order: 3,
  demos: { LineDotsDemo },
}

export default LineDotsPage
