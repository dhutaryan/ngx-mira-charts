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

import { GoalLine } from './goal-line'

// A day at a home with solar panels, in kW every hour: what the panels made,
// and what the home used.
const DAY = Array.from({ length: 24 }, (_, hour) => ({
  hour: `${String(hour).padStart(2, '0')}:00`,
  solar: Math.max(
    0,
    Math.round(42 * Math.sin(((hour - 5) / 14) * Math.PI)) / 10,
  ),
  usage:
    Math.round(
      (0.4 +
        (hour > 5 && hour < 9 ? 1.1 : 0) +
        (hour > 16 && hour < 23 ? 1.9 : 0)) *
        10,
    ) / 10,
}))

// A month by day, in kWh.
const MONTH = Array.from({ length: 31 }, (_, index) => ({
  day: String(index + 1),
  solar: Math.round(9 + 6 * Math.sin(index * 1.7)),
  usage: Math.round(12 + 4 * Math.sin(index / 3) + (index % 7 > 4 ? 3 : 0)),
}))

/**
 * #12: charts under a finger, to try on a phone or in the browser's device
 * mode: one that fits, one that scrolls in a box, cards to swipe, and a part
 * of the chart to drag.
 */
@Component({
  selector: 'app-touch-cases',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    GoalLine,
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
  ],
  templateUrl: './touch-cases.html',
  styles: `
    p {
      max-width: 70ch;
      margin: 0 0 12px;
      font-size: 0.875rem;
    }

    figure {
      max-width: 640px;
      margin: 0 0 20px;
    }

    figcaption {
      margin-bottom: 4px;
      font-size: 0.875rem;
    }

    .scroller {
      overflow-x: auto;
      border: 1px dashed #999;
    }

    .strip {
      display: flex;
      scroll-snap-type: x mandatory;
    }

    .card {
      flex: 0 0 100%;
      overflow: hidden;
      scroll-snap-align: start;
    }
  `,
})
export class TouchCases {
  protected readonly day = DAY
  protected readonly month = MONTH
  protected readonly cards = ['solar', 'usage'] as const

  // What the last click on the first chart found marked.
  protected readonly clicked = signal('nothing yet')
  protected readonly goal = signal(1.5)
}
