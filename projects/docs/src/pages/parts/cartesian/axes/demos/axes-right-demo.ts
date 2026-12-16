import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraLegend,
  MiraLine,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-axes-right-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    MiraLine,
    MiraTooltip,
    MiraLegend,
  ],
  template: `
    <mira-bar-chart
      [data]="year"
      ariaLabel="A home's usage, kWh, and the price of a kWh, €"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="month" />
      <mira-y-axis [tickFormat]="kwh" />
      <mira-y-axis position="right" [tickFormat]="euros" />
      <mira-bar dataKey="usage" name="Usage" fill="#3b82f6" />
      <mira-line
        dataKey="price"
        name="Price per kWh"
        stroke="#65a30d"
        yAxis="right"
      />
      <mira-tooltip />
      <mira-legend toggleable />
    </mira-bar-chart>
  `,
})
export class AxesRightDemo {
  protected readonly euros = new Intl.NumberFormat('en', {
    style: 'currency',
    currency: 'EUR',
  }).format

  // What a home used each month, in kWh, and what the grid charged for a
  // kWh, in €.
  protected readonly year = [
    { month: 'Jan', usage: 380, price: 0.34 },
    { month: 'Feb', usage: 340, price: 0.33 },
    { month: 'Mar', usage: 320, price: 0.31 },
    { month: 'Apr', usage: 280, price: 0.29 },
    { month: 'May', usage: 250, price: 0.27 },
    { month: 'Jun', usage: 230, price: 0.26 },
    { month: 'Jul', usage: 240, price: 0.25 },
    { month: 'Aug', usage: 240, price: 0.26 },
    { month: 'Sep', usage: 260, price: 0.28 },
    { month: 'Oct', usage: 300, price: 0.3 },
    { month: 'Nov', usage: 340, price: 0.32 },
    { month: 'Dec', usage: 390, price: 0.34 },
  ]

  protected readonly kwh = (value: number): string =>
    `${value.toLocaleString('en')} kWh`
}
