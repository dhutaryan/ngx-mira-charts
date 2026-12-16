import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-tooltip-format-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    MiraTooltip,
  ],
  template: `
    <figure>
      <figcaption>As the axis writes its labels</figcaption>
      <mira-bar-chart
        [data]="years"
        [height]="200"
        ariaLabel="What a home used each year, kWh"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="year" />
        <mira-y-axis [tickFormat]="compact" />
        <mira-bar dataKey="usage" name="Usage" fill="#3b82f6" />
        <mira-tooltip />
      </mira-bar-chart>
    </figure>

    <figure>
      <figcaption>[valueFormat]="kwh" on the bars</figcaption>
      <mira-bar-chart
        [data]="years"
        [height]="200"
        ariaLabel="What a home used each year, kWh, with the whole values in the tooltip"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="year" />
        <mira-y-axis [tickFormat]="compact" />
        <mira-bar
          dataKey="usage"
          name="Usage"
          fill="#3b82f6"
          [valueFormat]="kwh"
        />
        <mira-tooltip />
      </mira-bar-chart>
    </figure>
  `,
  styles: `
    :host {
      display: block;
    }

    figure {
      margin: 0;
    }

    figure + figure {
      margin-top: 16px;
    }

    figcaption {
      margin-bottom: 4px;
      font-size: 12px;
    }
  `,
})
export class TooltipFormatDemo {
  protected readonly compact = new Intl.NumberFormat('en', {
    notation: 'compact',
  }).format

  // What a home used each year, in kWh.
  protected readonly years = [
    { year: '2021', usage: 4120 },
    { year: '2022', usage: 3980 },
    { year: '2023', usage: 3610 },
    { year: '2024', usage: 3450 },
    { year: '2025', usage: 3300 },
  ]

  protected readonly kwh = (value: number): string =>
    `${value.toLocaleString('en')} kWh`
}
