import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import {
  MiraBar,
  MiraBarChart,
  MiraCartesianGrid,
  MiraCursor,
  MiraLegend,
  MiraTooltip,
  MiraXAxis,
  MiraYAxis,
} from 'ngx-mira-charts'

@Component({
  selector: 'app-theming-palette-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MiraBarChart,
    MiraCartesianGrid,
    MiraCursor,
    MiraXAxis,
    MiraYAxis,
    MiraBar,
    MiraTooltip,
    MiraLegend,
  ],
  template: `
    <button type="button" (click)="cooking.set(!cooking())">
      {{ cooking() ? 'Take cooking out' : 'Put cooking back' }}
    </button>

    <mira-bar-chart
      [data]="year"
      ariaLabel="What a home used, by what it went to, kWh"
    >
      <mira-cartesian-grid strokeDasharray="3 3" />
      <mira-cursor />
      <mira-x-axis dataKey="month" />
      <mira-y-axis />
      <mira-bar dataKey="heat" name="Heat" stackId="usage" />
      <mira-bar dataKey="water" name="Hot water" stackId="usage" />
      @if (cooking()) {
        <mira-bar dataKey="cooking" name="Cooking" stackId="usage" />
      }
      <mira-bar dataKey="washing" name="Washing" stackId="usage" />
      <mira-bar dataKey="car" name="Car" stackId="usage" />
      <mira-tooltip />
      <mira-legend toggleable />
    </mira-bar-chart>
  `,
  styles: `
    :host {
      display: block;
    }

    button {
      margin-bottom: 8px;
    }
  `,
})
export class ThemingPaletteDemo {
  /** Whether cooking is among the bars, or taken out. */
  protected readonly cooking = signal(true)

  // A year at a home with solar panels: what it used, in kWh, month by
  // month, split by what it went to. Heat goes in winter, the car more in
  // summer.
  protected readonly year = [
    { month: 'Jan', heat: 165, water: 70, cooking: 45, washing: 40, car: 60 },
    { month: 'Feb', heat: 130, water: 68, cooking: 44, washing: 38, car: 60 },
    { month: 'Mar', heat: 110, water: 65, cooking: 42, washing: 38, car: 65 },
    { month: 'Apr', heat: 72, water: 62, cooking: 40, washing: 36, car: 70 },
    { month: 'May', heat: 39, water: 58, cooking: 38, washing: 35, car: 80 },
    { month: 'Jun', heat: 15, water: 55, cooking: 36, washing: 34, car: 90 },
    { month: 'Jul', heat: 0, water: 52, cooking: 35, washing: 34, car: 119 },
    { month: 'Aug', heat: 0, water: 52, cooking: 35, washing: 34, car: 119 },
    { month: 'Sep', heat: 36, water: 56, cooking: 38, washing: 35, car: 95 },
    { month: 'Oct', heat: 84, water: 60, cooking: 40, washing: 36, car: 80 },
    { month: 'Nov', heat: 128, water: 66, cooking: 43, washing: 38, car: 65 },
    { month: 'Dec', heat: 172, water: 72, cooking: 46, washing: 40, car: 60 },
  ]
}
