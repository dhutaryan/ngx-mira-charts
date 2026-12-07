import { DecimalPipe } from '@angular/common'
import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraCursor,
  MiraLine,
  MiraLineChart,
  MiraTooltip,
  MiraTooltipContent,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-tooltip-template-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe,
    MiraLineChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
    MiraTooltip,
    MiraTooltipContent,
  ],
  template: `
    <mira-line-chart
      [data]="day"
      [height]="240"
      ariaLabel="Solar output and home usage, kW"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-line dataKey="solar" name="Solar" stroke="#d97706" />
      <mira-line dataKey="usage" name="Usage" stroke="#3b82f6" />
      <mira-tooltip>
        <ng-template miraTooltipContent let-items let-label="label">
          <div class="card">
            <div class="label">{{ label }}</div>
            @for (item of items; track item.dataKey) {
              <div class="item" [style.border-color]="item.color">
                <span>{{ item.name }}</span>
                <b>{{ item.value | number: '1.1-1' }} kW</b>
              </div>
            }
          </div>
        </ng-template>
      </mira-tooltip>
    </mira-line-chart>
  `,
  styles: `
    :host {
      display: block;
    }

    .card {
      padding: 8px 10px;
      border: 1px solid #334155;
      border-radius: 8px;
      background: #1e293b;
      box-shadow: 0 4px 12px rgb(0 0 0 / 25%);
      color: #f8fafc;
      font-size: 12px;
      line-height: 1.5;
    }

    .label {
      margin-bottom: 2px;
      color: #94a3b8;
    }

    /* A stripe in the series' color, since the text stays white. */
    .item {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      padding-left: 6px;
      border-left: 3px solid;
    }

    .item + .item {
      margin-top: 2px;
    }

    b {
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class TooltipTemplateDemo {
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
