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
 * Kept free of app models so the future `<employee-stats>` element can reuse it.
 */
export interface EmployeeStats {
  readonly name?: string;
  readonly performance: EmployeeStatsPerformance;
  readonly annualLeave: EmployeeStatsAnnualLeave;
  readonly attendancePercentage: number;
}

/** Identifiers emitted when a stats card is activated. */
export type EmployeeStatsCardId = 'performance' | 'annualLeave' | 'attendance';
