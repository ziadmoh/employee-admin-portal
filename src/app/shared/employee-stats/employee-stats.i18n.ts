import type { EmployeeStatsCardId } from './employee-stats.model';

/** Supported languages for the isolated employee-stats dictionary. */
export type EmployeeStatsLang = 'en' | 'ar';

interface EmployeeStatsDictionary {
  readonly cards: Readonly<Record<EmployeeStatsCardId, string>>;
  readonly ratings: Readonly<Record<string, string>>;
  readonly performanceOf: string;
  readonly leaveCaption: string;
  readonly attendanceCaption: Readonly<Record<'good' | 'average' | 'low', string>>;
  readonly empty: string;
}

const EN: EmployeeStatsDictionary = {
  cards: {
    performance: 'Performance',
    annualLeave: 'Annual leave',
    attendance: 'Attendance',
  },
  ratings: {
    Excellent: 'Excellent',
    'Very good': 'Very good',
    Good: 'Good',
    'Needs improvement': 'Needs improvement',
    'Not rated': 'Not rated',
  },
  performanceOf: '/100',
  leaveCaption: 'days left of {{total}} · {{used}} used',
  attendanceCaption: {
    good: 'Good attendance',
    average: 'Average attendance',
    low: 'Low attendance',
  },
  empty: 'No data',
};

const AR: EmployeeStatsDictionary = {
  cards: {
    performance: 'الأداء',
    annualLeave: 'الإجازة السنوية',
    attendance: 'الحضور',
  },
  ratings: {
    Excellent: 'ممتاز',
    'Very good': 'جيد جداً',
    Good: 'جيد',
    'Needs improvement': 'يحتاج إلى تحسين',
    'Not rated': 'غير مقيّم',
  },
  performanceOf: '/100',
  leaveCaption: 'متبقية من أصل {{total}} يومًا · المستخدم {{used}}',
  attendanceCaption: {
    good: 'حضور جيد',
    average: 'حضور متوسط',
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
