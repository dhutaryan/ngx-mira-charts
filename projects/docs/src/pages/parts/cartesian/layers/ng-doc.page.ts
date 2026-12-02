import { type NgDocPage } from '@ng-doc/core'

import Cartesian from '../ng-doc.category'
import { LayerAverageDemo } from './demos/layer-average-demo'
import { LayerBandDemo } from './demos/layer-band-demo'

const LayersPage: NgDocPage = {
  title: 'Layers of your own',
  mdFile: './index.md',
  category: Cartesian,
  order: 4,
  demos: { LayerAverageDemo, LayerBandDemo },
}

export default LayersPage
