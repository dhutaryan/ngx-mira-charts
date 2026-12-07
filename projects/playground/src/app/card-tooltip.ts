import { DecimalPipe } from '@angular/common'
import { ChangeDetectionStrategy, Component } from '@angular/core'
import { MiraTooltip, MiraTooltipContent } from 'ngx-mira-charts'

/**
 * A tooltip of the playground's own, to try a box of your own from outside
 * the library, wrapped in a component both charts take: the values in a dark
 * card, each series' name in its color.
 */
@Component({
  selector: 'app-card-tooltip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, MiraTooltip, MiraTooltipContent],
  template: `
    <mira-tooltip>
      <ng-template miraTooltipContent let-items let-label="label">
        <div class="card">
          <div class="label">{{ label }}</div>
          @for (item of items; track item.dataKey) {
            <div class="item">
              <span [style.color]="item.color">{{ item.name }}</span>
              <b>{{ item.value | number }}</b>
            </div>
          }
        </div>
      </ng-template>
    </mira-tooltip>
  `,
  styles: `
    .card {
      padding: 6px 10px;
      border: 1px solid #334155;
      border-radius: 8px;
      background: #1e293b;
      box-shadow: 0 4px 12px rgb(0 0 0 / 25%);
      color: #f8fafc;
      font-family: system-ui, sans-serif;
      font-size: 12px;
      line-height: 1.5;
    }

    .label {
      color: #94a3b8;
    }

    .item {
      display: flex;
      justify-content: space-between;
      gap: 16px;
    }

    b {
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class CardTooltip {}
