import { type NgDocPage } from '@ng-doc/core'

import { TouchDemo } from './demos/touch-demo'
import { TouchWideDemo } from './demos/touch-wide-demo'

const TouchPage: NgDocPage = {
  title: 'Touch screens',
  mdFile: './index.md',
  order: 8,
  demos: { TouchDemo, TouchWideDemo },
}

export default TouchPage
