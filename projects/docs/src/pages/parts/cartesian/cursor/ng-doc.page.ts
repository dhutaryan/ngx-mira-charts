import { type NgDocPage } from '@ng-doc/core'

import Cartesian from '../ng-doc.category'
import { CursorDemo } from './demos/cursor-demo'

const CursorPage: NgDocPage = {
  title: 'Cursor',
  mdFile: './index.md',
  category: Cartesian,
  order: 3,
  demos: { CursorDemo },
}

export default CursorPage
