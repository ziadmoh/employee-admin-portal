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

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** True when `value` has every field the stats cards read. */
export function isEmployeeStats(value: unknown): value is EmployeeStats {
  if (!isRecord(value)) {
    return false;
  }
  const performance = value['performance'];
  const annualLeave = value['annualLeave'];
  return (
    isRecord(performance) &&
    isFiniteNumber(performance['score']) &&
    typeof performance['rating'] === 'string' &&
    isRecord(annualLeave) &&
    isFiniteNumber(annualLeave['total']) &&
    isFiniteNumber(annualLeave['used']) &&
    isFiniteNumber(annualLeave['remaining']) &&
    isFiniteNumber(value['attendancePercentage'])
  );
}

/**
 * Accepts an object (Angular binding) or a JSON string (HTML attribute).
 * Invalid JSON, or data without the fields the cards need, becomes null; never throws.
 */
export function parseEmployeeStatsInput(
  value: EmployeeStats | string | null | undefined,
): EmployeeStats | null {
  if (value == null || value === '') {
    return null;
  }

  if (typeof value !== 'string') {
    return isEmployeeStats(value) ? value : null;
  }

  try {
    const parsed: unknown = JSON.parse(value);
    return isEmployeeStats(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
