import { type NgDocPage } from '@ng-doc/core'

import PieChart from '../ng-doc.category'
import { PieDonutDemo } from './demos/pie-donut-demo'
import { PieRingsDemo } from './demos/pie-rings-demo'
import { PieTotalDemo } from './demos/pie-total-demo'

const PieDonutsAndRingsPage: NgDocPage = {
  title: 'Donuts and rings',
  mdFile: './index.md',
  category: PieChart,
  order: 2,
  demos: { PieDonutDemo, PieRingsDemo, PieTotalDemo },
}

export default PieDonutsAndRingsPage
