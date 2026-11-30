import { type NgDocPage } from '@ng-doc/core'

import Cartesian from '../ng-doc.category'
import { GridDemo } from './demos/grid-demo'

const GridPage: NgDocPage = {
  title: 'Grid',
  mdFile: './index.md',
  category: Cartesian,
  order: 2,
  demos: { GridDemo },
}

export default GridPage
