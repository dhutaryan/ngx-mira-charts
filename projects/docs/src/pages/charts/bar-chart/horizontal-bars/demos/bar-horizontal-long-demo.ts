import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-bar-horizontal-long-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    MiraTooltip,
  ],
  template: `
    <figure>
      <figcaption>As wide as its labels, up to a third of the chart</figcaption>
      <mira-bar-chart
        horizontal
        [data]="appliances"
        [height]="160"
        ariaLabel="What three appliances of a home used in a year, kWh"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis />
        <mira-y-axis dataKey="appliance" />
        <mira-bar dataKey="usage" fill="#3b82f6" />
        <mira-tooltip />
      </mira-bar-chart>
    </figure>

    <figure>
      <figcaption>width="80"</figcaption>
      <mira-bar-chart
        horizontal
        [data]="appliances"
        [height]="160"
        ariaLabel="What three appliances of a home used in a year, kWh, on a y axis 80px wide"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-x-axis />
        <mira-y-axis dataKey="appliance" width="80" />
        <mira-bar dataKey="usage" fill="#3b82f6" />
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
export class BarHorizontalLongDemo {
  // A year at a home: what three of its appliances used, in kWh, one with a
  // long name.
  protected readonly appliances = [
    { appliance: 'Heat pump', usage: 3400 },
    { appliance: 'Pool pump, filter and heating system', usage: 900 },
    { appliance: 'Fridge', usage: 650 },
  ]
}
