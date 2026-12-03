import { type NgDocPage } from '@ng-doc/core'

import BarChart from '../ng-doc.category'
import { BarStackBesideDemo } from './demos/bar-stack-beside-demo'
import { BarStackedBelowZeroDemo } from './demos/bar-stacked-below-zero-demo'
import { BarStackedDemo } from './demos/bar-stacked-demo'

const StackedBarsPage: NgDocPage = {
  title: 'Stacked bars',
  mdFile: './index.md',
  category: BarChart,
  order: 3,
  demos: { BarStackedDemo, BarStackedBelowZeroDemo, BarStackBesideDemo },
}

export default StackedBarsPage
