import type { EmployeeStatsCardId } from './employee-stats.model';

/** Supported languages for the isolated employee-stats dictionary. */
export type EmployeeStatsLang = 'en' | 'ar';

interface EmployeeStatsDictionary {
  readonly cards: Readonly<Record<EmployeeStatsCardId, string>>;
  readonly ratings: Readonly<Record<string, string>>;
  readonly performanceOf: string;
  readonly performanceRingAria: string;
  readonly leaveCaption: string;
  readonly attendanceCaption: Readonly<Record<'good' | 'average' | 'low', string>>;
  readonly empty: string;
}

const EN: EmployeeStatsDictionary = {
  cards: {
    performance: 'Performance',
    annualLeave: 'Annual leave',
    attendance: 'Attendance %',
  },
  ratings: {
    Excellent: 'Excellent',
    Good: 'Good',
    Fair: 'Fair',
    'Needs improvement': 'Needs improvement',
    // Legacy API rating strings still translate if shown elsewhere.
    'Very good': 'Very good',
    'Not rated': 'Not rated',
  },
  performanceOf: '/100',
  performanceRingAria: 'Performance {{score}} out of 100',
  leaveCaption: '{{remaining}} of 21 days left',
  attendanceCaption: {
    good: 'Excellent attendance',
    average: 'Good attendance',
    low: 'Low attendance',
  },
  empty: 'No data',
};

const AR: EmployeeStatsDictionary = {
  cards: {
    performance: 'الأداء',
    annualLeave: 'الإجازة السنوية',
    attendance: 'نسبة الحضور',
  },
  ratings: {
    Excellent: 'ممتاز',
    Good: 'جيد',
    Fair: 'مقبول',
    'Needs improvement': 'يحتاج إلى تحسين',
    'Very good': 'جيد جداً',
    'Not rated': 'غير مقيّم',
  },
  performanceOf: '/100',
  performanceRingAria: 'الأداء {{score}} من 100',
  leaveCaption: '{{remaining}} من أصل 21 يوماً متبقية',
  attendanceCaption: {
    good: 'حضور ممتاز',
    average: 'حضور جيد',
    low: 'حضور منخفض',
  },
  empty: 'لا توجد بيانات',
};

/** Normalizes lang input; values other than `en` / `ar` fall back to English. */
export function parseEmployeeStatsLang(value: unknown): EmployeeStatsLang {
  return value === 'ar' ? 'ar' : 'en';
}

const DICTIONARIES: Readonly<Record<EmployeeStatsLang, EmployeeStatsDictionary>> = {
  en: EN,
  ar: AR,
};

/** Returns the tiny built-in dictionary for the given language. */
export function employeeStatsDictionary(lang: EmployeeStatsLang): EmployeeStatsDictionary {
  return DICTIONARIES[lang] ?? EN;
}

/** Translates a known rating; unknown values are returned unchanged. */
export function translateRating(lang: EmployeeStatsLang, rating: string): string {
  return employeeStatsDictionary(lang).ratings[rating] ?? rating;
}

/** Fills `{{token}}` placeholders in a dictionary template. */
export function formatStatsTemplate(
  template: string,
  values: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(values[key] ?? ''));
}
