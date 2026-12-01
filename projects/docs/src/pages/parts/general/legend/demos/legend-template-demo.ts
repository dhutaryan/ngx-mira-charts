import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraLegend,
  MiraLegendItemContent,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-legend-template-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    MiraLegend,
    MiraLegendItemContent,
  ],
  template: `
    <mira-line-chart
      [data]="day"
      [height]="240"
      ariaLabel="Solar output and home usage, kW"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
      <mira-line dataKey="usage" name="Usage" stroke="#3b82f6" />
      <mira-legend toggleable>
        <ng-template miraLegendItemContent let-item>
          <span class="pill" [class.off]="item.hidden">
            <span
              class="swatch"
              aria-hidden="true"
              [style.background]="item.hidden ? null : item.color"
            ></span>
            {{ item.name }}
          </span>
        </ng-template>
      </mira-legend>
    </mira-line-chart>
  `,
  styles: `
    :host {
      display: block;
    }

    /* A pill around the name; dashed while the series is hidden, when the
       legend grays it as well. */
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4em;
      padding: 0 0.6em;
      border: 1px solid;
      border-radius: 1em;
    }

    .pill.off {
      border-style: dashed;
    }

    /* The series' color, kept in forced colors and in print; gray, as the
       item, while the series is hidden. */
    .swatch {
      width: 0.6em;
      height: 0.6em;
      border-radius: 50%;
      background: currentColor;
      forced-color-adjust: none;
      print-color-adjust: exact;
    }
  `,
})
export class LegendTemplateDemo {
  // A sunny day at a home with solar panels: what they make and what the
  // home uses, in kW, every two hours.
  protected readonly day = [
    { hour: '00:00', solar: 0, usage: 0.4 },
    { hour: '02:00', solar: 0, usage: 0.3 },
    { hour: '04:00', solar: 0, usage: 0.3 },
    { hour: '06:00', solar: 0.3, usage: 0.9 },
    { hour: '08:00', solar: 1.6, usage: 1.4 },
    { hour: '10:00', solar: 3.2, usage: 0.8 },
    { hour: '12:00', solar: 4.1, usage: 1.1 },
    { hour: '14:00', solar: 3.6, usage: 0.9 },
    { hour: '16:00', solar: 2.1, usage: 1.2 },
    { hour: '18:00', solar: 0.6, usage: 2.3 },
    { hour: '20:00', solar: 0, usage: 2 },
    { hour: '22:00', solar: 0, usage: 0.9 },
  ]
}
