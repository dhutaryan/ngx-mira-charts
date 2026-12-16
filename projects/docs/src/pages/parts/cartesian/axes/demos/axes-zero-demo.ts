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
  selector: 'app-axes-zero-demo',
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
      ariaLabel="A home's balance with the grid, kWh, and the price of a kWh, €"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="month" />
      <mira-y-axis />
      <mira-y-axis position="right" [tickFormat]="euros" />
      <mira-bar dataKey="balance" name="Balance" fill="#db2777" />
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
export class AxesZeroDemo {
  protected readonly euros = new Intl.NumberFormat('en', {
    style: 'currency',
    currency: 'EUR',
  }).format

  // What a home used less what its panels made, in kWh, month by month,
  // below zero where they made more, and what the grid charged for a kWh,
  // in €.
  protected readonly year = [
    { month: 'Jan', balance: 260, price: 0.34 },
    { month: 'Feb', balance: 140, price: 0.33 },
    { month: 'Mar', balance: -60, price: 0.31 },
    { month: 'Apr', balance: -240, price: 0.29 },
    { month: 'May', balance: -390, price: 0.27 },
    { month: 'Jun', balance: -430, price: 0.26 },
    { month: 'Jul', balance: -440, price: 0.25 },
    { month: 'Aug', balance: -340, price: 0.26 },
    { month: 'Sep', balance: -160, price: 0.28 },
    { month: 'Oct', balance: 40, price: 0.3 },
    { month: 'Nov', balance: 210, price: 0.32 },
    { month: 'Dec', balance: 300, price: 0.34 },
  ]
}
