import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraArea,
  MiraAreaChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-area-own-gradient-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraAreaChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraArea,
  ],
  template: `
    <!-- Takes no room on the page, but stays in it: a gradient in an svg
         that isn't rendered at all isn't drawn in some browsers. -->
    <svg width="0" height="0" style="position: absolute" aria-hidden="true">
      <defs>
        <linearGradient id="area-demo-sunset" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#d97706" stop-opacity="0.6" />
          <stop offset="0.5" stop-color="#f59e0b" stop-opacity="0.3" />
          <stop offset="1" stop-color="#fde68a" stop-opacity="0.05" />
        </linearGradient>
      </defs>
    </svg>

    <mira-area-chart [data]="day" ariaLabel="Solar output, kW">
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-area
        dataKey="solar"
        stroke="#d97706"
        fill="url(#area-demo-sunset)"
        fillOpacity="1"
      />
    </mira-area-chart>
  `,
})
export class AreaOwnGradientDemo {
  // What a home's solar panels make on a sunny day, in kW, every two hours.
  protected readonly day = [
    { hour: '00:00', solar: 0 },
    { hour: '02:00', solar: 0 },
    { hour: '04:00', solar: 0 },
    { hour: '06:00', solar: 0.3 },
    { hour: '08:00', solar: 1.6 },
    { hour: '10:00', solar: 3.2 },
    { hour: '12:00', solar: 4.1 },
    { hour: '14:00', solar: 3.6 },
    { hour: '16:00', solar: 2.1 },
    { hour: '18:00', solar: 0.6 },
    { hour: '20:00', solar: 0 },
    { hour: '22:00', solar: 0 },
  ]
}
