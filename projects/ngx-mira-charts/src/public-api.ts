/*
 * Public API Surface of ngx-mira-charts
 */

export type {
  ChartDatum,
  ChartMargin,
  ChartSize,
  PlotArea,
} from './lib/core/types'
export type { LineCurve, Point } from './lib/core/utils/path'
export type { Span } from './lib/core/utils/stack'
export type { AxisScale, Tick } from './lib/core/utils/scale'
export type { ActiveDatum } from './lib/core/cartesian/cartesian-context'
export { MiraCartesianContext } from './lib/core/cartesian/cartesian-context'
export { MiraChart } from './lib/core/chart'
export { MiraCartesianChart } from './lib/core/cartesian/cartesian-chart'
export {
  MiraChartLayer,
  MiraLayerContent,
  MiraTopLayerContent,
} from './lib/core/chart-layer'
export type { LegendIcon } from './lib/core/series'
export { MiraSeries } from './lib/core/series'
export { MiraCartesianGrid } from './lib/core/cartesian/cartesian-grid'
export { MiraCursor } from './lib/core/cartesian/cursor'
export type { TooltipContext, TooltipItem } from './lib/core/tooltip'
export { MiraTooltip, MiraTooltipContent } from './lib/core/tooltip'
export type {
  LegendItem,
  LegendItemContext,
  LegendPosition,
} from './lib/core/legend'
export { MiraLegend, MiraLegendItemContent } from './lib/core/legend'
export { MiraXAxis } from './lib/core/cartesian/x-axis'
export type { YAxisPosition } from './lib/core/cartesian/y-axis'
export { MiraYAxis } from './lib/core/cartesian/y-axis'
export { MiraLineChart } from './lib/line-chart/line-chart'
export { MiraLine } from './lib/line-chart/line'
export { MiraBarChart } from './lib/bar-chart/bar-chart'
export { MiraBar } from './lib/bar-chart/bar'
export { MiraAreaChart } from './lib/area-chart/area-chart'
export { MiraArea } from './lib/area-chart/area'
export type { ActiveSlice } from './lib/pie-chart/pie-context'
export { MiraPieContext } from './lib/pie-chart/pie-context'
export { MiraPieChart } from './lib/pie-chart/pie-chart'
export { MiraPie } from './lib/pie-chart/pie'
