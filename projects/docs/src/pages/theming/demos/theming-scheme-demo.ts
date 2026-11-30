import { ChangeDetectionStrategy, Component } from '@angular/core'
import {
  MiraCartesianGrid,
  MiraCursor,
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-theming-scheme-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraLineChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraLine,
  ],
  template: `
    <figure class="light">
      <figcaption>color-scheme: light</figcaption>
      <mira-line-chart
        [data]="day"
        [height]="180"
        ariaLabel="Solar output, kW, in a light box"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-line dataKey="solar" stroke="#d97706" />
      </mira-line-chart>
    </figure>

    <figure class="dark">
      <figcaption>color-scheme: dark</figcaption>
      <mira-line-chart
        [data]="day"
        [height]="180"
        ariaLabel="Solar output, kW, in a dark box"
      >
        <mira-cartesian-grid strokeDasharray="3 3" />
        <mira-cursor />
        <mira-x-axis dataKey="hour" />
        <mira-y-axis />
        <mira-line dataKey="solar" stroke="#d97706" />
      </mira-line-chart>
    </figure>
  `,
  styles: `
    /* Each box is a page of its own scheme, with that scheme's colors. These
       docs set --mira-background to their own background, so each box sets
       it back to its own. */
    :host {
      display: block;
    }

    figure {
      --mira-background: Canvas;

      margin: 0;
      padding: 12px;
      border: 1px solid rgb(128 128 128 / 0.4);
      border-radius: 8px;
      background: Canvas;
      color: CanvasText;
    }

    figure + figure {
      margin-top: 16px;
    }

    figcaption {
      margin-bottom: 4px;
      font-size: 12px;
    }

    .light {
      color-scheme: light;
    }

    .dark {
      color-scheme: dark;
    }
  `,
})
export class ThemingSchemeDemo {
  // What a home's solar panels made on a sunny day, in kW, every two hours.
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
