import { type NgDocPage } from '@ng-doc/core'

import General from '../ng-doc.category'
import { TooltipDemo } from './demos/tooltip-demo'
import { TooltipFormatDemo } from './demos/tooltip-format-demo'
import { TooltipPieDemo } from './demos/tooltip-pie-demo'
import { TooltipTemplateDemo } from './demos/tooltip-template-demo'

const TooltipPage: NgDocPage = {
  title: 'Tooltip',
  mdFile: './index.md',
  category: General,
  order: 1,
  demos: {
    TooltipDemo,
    TooltipFormatDemo,
    TooltipPieDemo,
    TooltipTemplateDemo,
  },
}

export default TooltipPage
