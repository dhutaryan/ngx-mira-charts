Install the package with your favorite package manager:

```bash
npm install ngx-mira-charts
```

```bash
pnpm add ngx-mira-charts
```

```bash
yarn add ngx-mira-charts
```

It needs **Angular 20.2** or a later 20.x. Its peer dependencies, `@angular/core` and `@angular/common`, are in every Angular project already, and it has no other runtime dependencies beyond `tslib`: no d3 and no chart engine. It works with zone.js and without it.

## Use it in a component

Each part of a chart is a standalone component. Import the ones your template uses:

```ts
import { Component } from '@angular/core'
import {
  MiraLine,
  MiraLineChart,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-solar-chart',
  imports: [MiraLineChart, MiraXAxis, MiraYAxis, MiraLine],
  template: `
    <mira-line-chart [data]="day" ariaLabel="Solar output, kW">
      <mira-x-axis dataKey="hour" />
      <mira-y-axis />
      <mira-line dataKey="solar" />
    </mira-line-chart>
  `,
})
export class SolarChart {
  protected readonly day = [
    { hour: '06:00', solar: 0.3 },
    { hour: '12:00', solar: 4.1 },
    { hour: '18:00', solar: 0.6 },
  ]
}
```

`ariaLabel` names the chart for screen readers. The [line chart](/charts/line-chart/overview) page shows a chart like this one at work.
