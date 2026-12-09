/** Performance summary returned with each employee record. */
export interface EmployeePerformance {
  readonly score: number;
  readonly rating: string;
}

/** Annual leave counters returned with each employee record. */
export interface EmployeeAnnualLeave {
  readonly total: number;
  readonly used: number;
  readonly remaining: number;
}

/** Full employee record from the mock API. */
export interface Employee {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly address: string;
  readonly phone: string;
  readonly performance: EmployeePerformance;
  readonly annualLeave: EmployeeAnnualLeave;
  readonly attendancePercentage: number;
}

/** Writable employee fields for create and update requests. */
export interface EmployeePayload {
  readonly name: string;
  readonly email: string;
  readonly address: string;
  readonly phone: string;
}

/** Paginated employee list response from `GET /employees`. */
export interface EmployeesPage {
  readonly data: readonly Employee[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}
