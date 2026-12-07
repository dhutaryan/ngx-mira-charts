import { type NgDocPage } from '@ng-doc/core'

import { AnimationsBarsDemo } from './demos/animations-bars-demo'
import { AnimationsDemo } from './demos/animations-demo'
import { AnimationsPieDemo } from './demos/animations-pie-demo'
import { AnimationsSettingsDemo } from './demos/animations-settings-demo'

const AnimationsPage: NgDocPage = {
  title: 'Animations',
  mdFile: './index.md',
  order: 7,
  demos: {
    AnimationsDemo,
    AnimationsBarsDemo,
    AnimationsPieDemo,
    AnimationsSettingsDemo,
  },
}

export default AnimationsPage
