import { type NgDocPage } from '@ng-doc/core'

import LineChart from '../ng-doc.category'
import { LineCurveDemo } from './demos/line-curve-demo'

const LineCurvesPage: NgDocPage = {
  title: 'Curves',
  mdFile: './index.md',
  category: LineChart,
  order: 2,
  demos: { LineCurveDemo },
}

export default LineCurvesPage
