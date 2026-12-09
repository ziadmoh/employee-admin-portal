import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  input,
  output,
} from '@angular/core';

import {
  employeeStatsDictionary,
  formatStatsTemplate,
  translateRating,
  type EmployeeStatsLang,
} from './employee-stats.i18n';
import type { EmployeeStats, EmployeeStatsCardId } from './employee-stats.model';

type StatsTone = 'good' | 'average' | 'low';

interface StatsCardView {
  readonly id: EmployeeStatsCardId;
  readonly label: string;
  readonly value: string;
  readonly suffix: string | null;
  readonly caption: string;
  readonly tone: StatsTone;
}

/**
 * Presentational three-card employee stats (Figure 5 style).
 * Shadow DOM and no app imports so it can become `<employee-stats>` later.
 */
@Component({
  selector: 'app-employee-stats',
  templateUrl: './employee-stats.html',
  styleUrl: './employee-stats.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.ShadowDom,
  host: {
    '[attr.dir]': 'textDir()',
    '[attr.lang]': 'lang()',
  },
})
export class EmployeeStatsComponent {
  /** Employee stats payload; null renders empty placeholders. */
  readonly employee = input<EmployeeStats | null>(null);

  /** Active dictionary / direction language. */
  readonly lang = input<EmployeeStatsLang>('en');

  /** Emitted when a stats card is activated. */
  readonly cardClick = output<EmployeeStatsCardId>();

  protected readonly textDir = computed(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));

  protected readonly cards = computed<readonly StatsCardView[]>(() => {
    const lang = this.lang();
    const dict = employeeStatsDictionary(lang);
    const employee = this.employee();

    const performanceScore = employee?.performance.score ?? 0;
    const leave = employee?.annualLeave;
    const attendance = employee?.attendancePercentage ?? 0;

    return [
      {
        id: 'performance',
        label: dict.cards.performance,
        value: String(performanceScore),
        suffix: dict.performanceOf,
        caption: translateRating(lang, employee?.performance.rating ?? 'Not rated'),
        tone: toneFromScore(performanceScore),
      },
      {
        id: 'annualLeave',
        label: dict.cards.annualLeave,
        value: String(leave?.remaining ?? 0),
        suffix: null,
        caption: formatStatsTemplate(dict.leaveCaption, {
          remaining: leave?.remaining ?? 0,
          total: leave?.total ?? 0,
          used: leave?.used ?? 0,
        }),
        tone: toneFromRatio(leave?.remaining ?? 0, leave?.total ?? 0),
      },
      {
        id: 'attendance',
        label: dict.cards.attendance,
        value: `${attendance}%`,
        suffix: null,
        caption: dict.attendanceCaption[toneFromScore(attendance)],
        tone: toneFromScore(attendance),
      },
    ];
  });

  /** Activates a card and emits its id. */
  protected onCardActivate(cardId: EmployeeStatsCardId): void {
    this.cardClick.emit(cardId);
  }
}

function toneFromScore(score: number): StatsTone {
  if (score >= 85) {
    return 'good';
  }
  if (score >= 70) {
    return 'average';
  }
  return 'low';
}

function toneFromRatio(remaining: number, total: number): StatsTone {
  if (total <= 0) {
    return 'average';
  }
  return toneFromScore((remaining / total) * 100);
}
