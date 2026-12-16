import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import {
  MiraArea,
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraLegend,
  MiraLine,
  MiraLineChart,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

// A home's energy over half a year, in kWh: what it used, from its solar
// panels and from the grid, what it used the year before, and what the grid
// charged for a kWh, in €.
const MONTHS = [
  { month: 'Jan', solar: 0, grid: 410, usage: 410, lastYear: 450, price: 0.31 },
  {
    month: 'Mar',
    solar: 120,
    grid: 260,
    usage: 380,
    lastYear: 400,
    price: 0.3,
  },
  {
    month: 'May',
    solar: 260,
    grid: 110,
    usage: 370,
    lastYear: 350,
    price: 0.27,
  },
  {
    month: 'Jul',
    solar: 300,
    grid: 80,
    usage: 380,
    lastYear: 370,
    price: 0.24,
  },
  {
    month: 'Sep',
    solar: 180,
    grid: 170,
    usage: 350,
    lastYear: 380,
    price: 0.26,
  },
  { month: 'Nov', solar: 0, grid: 390, usage: 390, lastYear: 430, price: 0.29 },
]

/**
 * Bars with a line or an area in the same chart, which take the bar chart's
 * bands, a point in the middle of each; and a second y axis, on the right,
 * for a measure of another size, with zero at the same height on both, and
 * stacks on each side.
 */
@Component({
  selector: 'app-combo-charts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraLineChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    MiraLine,
    MiraArea,
    MiraTooltip,
    MiraLegend,
  ],
  template: `
    <div class="cases">
      <figure>
        <figcaption>
          1. This year's usage as bars, last year's as a line: one unit, one
          axis
        </figcaption>
        <mira-bar-chart [data]="months" [height]="240">
          <mira-cartesian-grid strokeDasharray="3 3" />
          <mira-cursor />
          <mira-x-axis dataKey="month" />
          <mira-y-axis />
          <mira-bar dataKey="usage" fill="#3b82f6" />
          <mira-line dataKey="lastYear" name="last year" stroke="#6b7280" />
          <mira-tooltip />
          <mira-legend toggleable />
        </mira-bar-chart>
      </figure>

      <figure>
        <figcaption>
          2. Solar and grid stacked, and usage as a line, which runs along the
          stacks' tops
        </figcaption>
        <mira-bar-chart [data]="months" [height]="240">
          <mira-cartesian-grid strokeDasharray="3 3" />
          <mira-cursor />
          <mira-x-axis dataKey="month" />
          <mira-y-axis />
          <mira-bar dataKey="solar" fill="#d97706" stackId="power" />
          <mira-bar dataKey="grid" fill="#3b82f6" stackId="power" />
          <mira-line dataKey="usage" stroke="#059669" />
          <mira-tooltip />
          <mira-legend toggleable />
        </mira-bar-chart>
      </figure>

      <figure>
        <figcaption>
          3. Last year as an area, written before the bars, so it's under them
        </figcaption>
        <mira-bar-chart [data]="months" [height]="240">
          <mira-cartesian-grid strokeDasharray="3 3" />
          <mira-cursor />
          <mira-x-axis dataKey="month" />
          <mira-y-axis />
          <mira-area dataKey="lastYear" name="last year" stroke="#6b7280" />
          <mira-bar dataKey="usage" fill="#3b82f6" />
          <mira-tooltip />
          <mira-legend toggleable />
        </mira-bar-chart>
      </figure>

      <figure>
        <figcaption>
          4. Usage as bars and the price of a kWh as a line, measured on a y
          axis of its own, on the right. On the one y axis, the price, under 1,
          lies flat on zero
        </figcaption>
        <button type="button" (click)="priceOnRight.set(!priceOnRight())">
          price:
          {{ priceOnRight() ? 'on a y axis of its own' : 'on the one y axis' }}
        </button>
        <mira-bar-chart [data]="months" [height]="240">
          <mira-cartesian-grid strokeDasharray="3 3" />
          <mira-cursor />
          <mira-x-axis dataKey="month" />
          <mira-y-axis />
          @if (priceOnRight()) {
            <mira-y-axis position="right" [tickFormat]="euros" />
          }
          <mira-bar dataKey="usage" fill="#3b82f6" />
          <mira-line
            dataKey="price"
            name="price per kWh"
            stroke="#db2777"
            [yAxis]="priceOnRight() ? 'right' : 'left'"
          />
          <mira-tooltip />
          <mira-legend toggleable />
        </mira-bar-chart>
      </figure>

      <figure>
        <figcaption>
          5. The same scale on both sides: a right y axis with no series of its
          own repeats the left one, for a wide chart
        </figcaption>
        <mira-bar-chart [data]="months" [height]="240">
          <mira-cartesian-grid strokeDasharray="3 3" />
          <mira-cursor />
          <mira-x-axis dataKey="month" />
          <mira-y-axis />
          <mira-y-axis position="right" />
          <mira-bar dataKey="usage" fill="#3b82f6" />
          <mira-tooltip />
        </mira-bar-chart>
      </figure>

      <figure>
        <figcaption>6. One y axis, on the right</figcaption>
        <mira-line-chart [data]="months" [height]="240">
          <mira-cartesian-grid strokeDasharray="3 3" />
          <mira-cursor />
          <mira-x-axis dataKey="month" />
          <mira-y-axis position="right" />
          <mira-line dataKey="usage" stroke="#3b82f6" />
          <mira-tooltip />
        </mira-line-chart>
      </figure>

      <figure>
        <figcaption>
          7. Zero at the same height on both y axes. The panels' kWh less the
          grid's, below zero in winter: both axes take the same steps, so each
          price tick is on a grid line. The usage, above zero: each axis keeps
          its own ticks. With the price hidden, its axis shows only its line
        </figcaption>
        <button type="button" (click)="netOnLeft.set(!netOnLeft())">
          left: {{ netOnLeft() ? 'panels less grid' : 'usage' }}
        </button>
        <mira-bar-chart [data]="months" [height]="240">
          <mira-cartesian-grid strokeDasharray="3 3" />
          <mira-cursor />
          <mira-x-axis dataKey="month" />
          <mira-y-axis />
          <mira-y-axis position="right" [tickFormat]="euros" />
          <mira-bar
            [dataKey]="netOnLeft() ? 'net' : 'usage'"
            [name]="netOnLeft() ? 'panels less grid' : 'usage'"
            fill="#3b82f6"
          />
          <mira-line
            dataKey="price"
            name="price per kWh"
            stroke="#db2777"
            yAxis="right"
          />
          <mira-tooltip />
          <mira-legend toggleable />
        </mira-bar-chart>
      </figure>

      <figure>
        <figcaption>
          8. A stack on each side, all four bars with stackId="month": solar and
          grid in kWh on the left, and the bill in € on the right, what the
          grid's kWh cost and a fixed fee. A stack takes in only the series on
          its side, so each band has two
        </figcaption>
        <mira-bar-chart [data]="months" [height]="240">
          <mira-cartesian-grid strokeDasharray="3 3" />
          <mira-cursor />
          <mira-x-axis dataKey="month" />
          <mira-y-axis />
          <mira-y-axis position="right" [tickFormat]="wholeEuros" />
          <mira-bar dataKey="solar" fill="#d97706" stackId="month" />
          <mira-bar dataKey="grid" fill="#3b82f6" stackId="month" />
          <mira-bar
            dataKey="cost"
            name="grid's cost"
            fill="#db2777"
            stackId="month"
            yAxis="right"
          />
          <mira-bar
            dataKey="fee"
            name="fixed fee"
            fill="#f9a8d4"
            stackId="month"
            yAxis="right"
          />
          <mira-tooltip />
          <mira-legend toggleable />
        </mira-bar-chart>
      </figure>
    </div>
  `,
  styles: `
    .cases {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 16px 24px;
      margin-top: 8px;
    }

    figure {
      margin: 0;
    }

    figcaption {
      min-height: 2.6em;
      margin-bottom: 4px;
      font-size: 0.875rem;
    }
  `,
})
export class ComboCharts {
  // With what the panels gave less what the grid gave, below zero in winter,
  // and the bill in whole €: what the grid's kWh cost, and a fixed fee.
  protected readonly months = MONTHS.map((month) => ({
    ...month,
    net: month.solar - month.grid,
    cost: Math.round(month.grid * month.price),
    fee: 15,
  }))

  protected readonly priceOnRight = signal(true)
  protected readonly netOnLeft = signal(true)
  protected readonly euros = new Intl.NumberFormat('en', {
    style: 'currency',
    currency: 'EUR',
  }).format

  protected readonly wholeEuros = new Intl.NumberFormat('en', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format
}
