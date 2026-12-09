/** Performance summary shown on an employee-stats card. */
export interface EmployeeStatsPerformance {
  readonly score: number;
  readonly rating: string;
}

/** Annual leave counters shown on an employee-stats card. */
export interface EmployeeStatsAnnualLeave {
  readonly total: number;
  readonly used: number;
  readonly remaining: number;
}

/**
 * Presentational employee stats for {@link EmployeeStatsComponent}.
 * Kept free of app models so the `<employee-stats>` element can reuse it.
 */
export interface EmployeeStats {
  readonly name?: string;
  readonly performance: EmployeeStatsPerformance;
  readonly annualLeave: EmployeeStatsAnnualLeave;
  readonly attendancePercentage: number;
}

/** Identifiers emitted when a stats card is activated. */
export type EmployeeStatsCardId = 'performance' | 'annualLeave' | 'attendance';

/**
 * Accepts an object (Angular binding) or a JSON string (HTML attribute).
 * Invalid JSON becomes null; never throws.
 */
export function parseEmployeeStatsInput(
  value: EmployeeStats | string | null | undefined,
): EmployeeStats | null {
  if (value == null || value === '') {
    return null;
  }

  if (typeof value !== 'string') {
    return value;
  }

  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as EmployeeStats;
  } catch {
    return null;
  }
}
