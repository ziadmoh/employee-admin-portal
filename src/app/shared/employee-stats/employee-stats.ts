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

/** Reference annual-leave allowance used for the leave progress bar (days). */
export const ANNUAL_LEAVE_ALLOWANCE_DAYS = 21;

/**
 * Performance badge thresholds (inclusive lower bounds).
 * >= 85 Excellent, >= 70 Good, >= 50 Fair, else Needs improvement.
 */
export const PERFORMANCE_EXCELLENT_MIN = 85;
export const PERFORMANCE_GOOD_MIN = 70;
export const PERFORMANCE_FAIR_MIN = 50;

/**
 * Attendance caption thresholds (inclusive lower bounds).
 * >= 90 Excellent attendance, >= 75 Good, else Low.
 */
export const ATTENDANCE_EXCELLENT_MIN = 90;
export const ATTENDANCE_GOOD_MIN = 75;

/** SVG ring geometry (viewBox 0 0 44 44, radius 18). */
const RING_RADIUS = 18;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface StatsCardView {
  readonly id: EmployeeStatsCardId;
  readonly label: string;
  readonly value: string;
  readonly suffix: string | null;
  readonly caption: string;
  readonly tone: StatsTone;
  readonly ring: {
    readonly dashOffset: number;
    readonly circumference: number;
    readonly ariaLabel: string;
    readonly percentLabel: string;
  } | null;
  /** Days-used progress 0–100 against {@link ANNUAL_LEAVE_ALLOWANCE_DAYS}; null when N/A. */
  readonly leaveProgress: number | null;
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
    const daysLeft = employee.annualLeave.remaining;
    const performanceScore = employee.performance.score;
    const attendance = employee.attendancePercentage;
    const ratingKey = ratingFromPerformance(performanceScore);
    const performanceTone = toneFromPerformance(performanceScore);
    const attendanceTone = toneFromAttendance(attendance);
    const clampedScore = clamp(performanceScore, 0, 100);
    const dashOffset = RING_CIRCUMFERENCE * (1 - clampedScore / 100);

    return [
      {
        id: 'performance',
        label: dict.cards.performance,
        value: String(performanceScore),
        suffix: dict.performanceOf,
        caption: translateRating(lang, ratingKey),
        tone: performanceTone,
        ring: {
          dashOffset,
          circumference: RING_CIRCUMFERENCE,
          ariaLabel: formatStatsTemplate(dict.performanceRingAria, { score: performanceScore }),
          percentLabel: `${clampedScore}%`,
        },
        leaveProgress: null,
      },
      {
        id: 'annualLeave',
        label: dict.cards.annualLeave,
        value: String(daysLeft),
        suffix: null,
        caption: formatStatsTemplate(dict.leaveCaption, {
          remaining: daysLeft,
        }),
        tone: toneFromLeaveDays(daysLeft),
        ring: null,
        leaveProgress: leaveProgressPercent(daysLeft),
      },
      {
        id: 'attendance',
        label: dict.cards.attendance,
        value: `${attendance}%`,
        suffix: null,
        caption: dict.attendanceCaption[attendanceTone],
        tone: attendanceTone,
        ring: null,
        leaveProgress: null,
      },
    ];
  });

  /** Activates a card and emits its id. */
  protected onCardActivate(cardId: EmployeeStatsCardId): void {
    this.cardClick.emit(cardId);
  }
}

/** Maps a performance score to the Figure 5 rating badge label key. */
export function ratingFromPerformance(score: number): string {
  if (score >= PERFORMANCE_EXCELLENT_MIN) {
    return 'Excellent';
  }
  if (score >= PERFORMANCE_GOOD_MIN) {
    return 'Good';
  }
  if (score >= PERFORMANCE_FAIR_MIN) {
    return 'Fair';
  }
  return 'Needs improvement';
}

function toneFromPerformance(score: number): StatsTone {
  if (score >= PERFORMANCE_EXCELLENT_MIN) {
    return 'good';
  }
  if (score >= PERFORMANCE_FAIR_MIN) {
    return 'average';
  }
  return 'low';
}

function toneFromAttendance(percentage: number): StatsTone {
  if (percentage >= ATTENDANCE_EXCELLENT_MIN) {
    return 'good';
  }
  if (percentage >= ATTENDANCE_GOOD_MIN) {
    return 'average';
  }
  return 'low';
}

function toneFromLeaveDays(daysLeft: number): StatsTone {
  if (daysLeft > ANNUAL_LEAVE_ALLOWANCE_DAYS) {
    return 'good';
  }
  return toneFromPerformance((daysLeft / ANNUAL_LEAVE_ALLOWANCE_DAYS) * 100);
}

/**
 * Days used vs the 21-day reference allowance.
 * If days left exceed the allowance, treat used as 0.
 */
export function leaveUsedDays(daysLeft: number): number {
  if (daysLeft > ANNUAL_LEAVE_ALLOWANCE_DAYS) {
    return 0;
  }
  return Math.max(0, ANNUAL_LEAVE_ALLOWANCE_DAYS - daysLeft);
}

/** Clamped 0–100 progress for the leave used bar. */
export function leaveProgressPercent(daysLeft: number): number {
  const used = leaveUsedDays(daysLeft);
  return clamp((used / ANNUAL_LEAVE_ALLOWANCE_DAYS) * 100, 0, 100);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
