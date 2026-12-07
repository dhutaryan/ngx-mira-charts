import { type NgDocPage } from '@ng-doc/core'

import General from '../ng-doc.category'
import { LegendDemo } from './demos/legend-demo'
import { LegendHiddenDemo } from './demos/legend-hidden-demo'
import { LegendOutsideDemo } from './demos/legend-outside-demo'
import { LegendPieDemo } from './demos/legend-pie-demo'
import { LegendPositionDemo } from './demos/legend-position-demo'
import { LegendTemplateDemo } from './demos/legend-template-demo'

const LegendPage: NgDocPage = {
  title: 'Legend',
  mdFile: './index.md',
  category: General,
  order: 2,
  demos: {
    LegendDemo,
    LegendHiddenDemo,
    LegendPieDemo,
    LegendPositionDemo,
    LegendTemplateDemo,
    LegendOutsideDemo,
  },
}

export default LegendPage
