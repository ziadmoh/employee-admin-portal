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
  parseEmployeeStatsLang,
  translateRating,
  type EmployeeStatsLang,
} from './employee-stats.i18n';
import {
  parseEmployeeStatsInput,
  type EmployeeStats,
  type EmployeeStatsCardId,
} from './employee-stats.model';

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
 * Shadow DOM and no app imports so it can ship as `<employee-stats>`.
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
  /**
   * Employee stats payload. Accepts an object (Angular binding) or a JSON string
   * (HTML attribute on the custom element). Invalid JSON becomes null.
   */
  readonly employee = input<EmployeeStats | null, EmployeeStats | string | null | undefined>(null, {
    transform: parseEmployeeStatsInput,
  });

  /** Active dictionary / direction language (`en` | `ar`; anything else → `en`). */
  readonly lang = input<EmployeeStatsLang, unknown>('en', {
    transform: parseEmployeeStatsLang,
  });

  /** Emitted when a stats card is activated. */
  readonly cardClick = output<EmployeeStatsCardId>();

  protected readonly textDir = computed(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));

  protected readonly emptyMessage = computed(() => employeeStatsDictionary(this.lang()).empty);

  protected readonly cards = computed<readonly StatsCardView[]>(() => {
    const employee = this.employee();
    if (!employee) {
      return [];
    }

    const lang = this.lang();
    const dict = employeeStatsDictionary(lang);
    const leave = employee.annualLeave;
    const performanceScore = employee.performance.score;
    const attendance = employee.attendancePercentage;

    return [
      {
        id: 'performance',
        label: dict.cards.performance,
        value: String(performanceScore),
        suffix: dict.performanceOf,
        caption: translateRating(lang, employee.performance.rating),
        tone: toneFromScore(performanceScore),
      },
      {
        id: 'annualLeave',
        label: dict.cards.annualLeave,
        value: String(leave.remaining),
        suffix: null,
        caption: formatStatsTemplate(dict.leaveCaption, {
          remaining: leave.remaining,
          total: leave.total,
          used: leave.used,
        }),
        tone: toneFromRatio(leave.remaining, leave.total),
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
