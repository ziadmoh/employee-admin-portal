import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import { API_BASE_URL } from '@core/config/api.config';

import type { Employee, EmployeePayload, EmployeesPage } from '../models/employee.model';

/**
 * HTTP client for employee CRUD endpoints on the mock API.
 */
@Injectable({ providedIn: 'root' })
export class EmployeesApi {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  /** Loads one page of employees; optional `search` maps to the `q` query param. */
  list(page: number, limit: number, search?: string): Observable<EmployeesPage> {
    let params = new HttpParams().set('_page', String(page)).set('_limit', String(limit));

    if (search !== undefined && search.trim() !== '') {
      params = params.set('q', search.trim());
    }

    return this.http.get<EmployeesPage>(`${this.apiBaseUrl}/employees`, { params });
  }

  /** Loads a single employee by id. */
  get(id: string): Observable<Employee> {
    return this.http.get<Employee>(`${this.apiBaseUrl}/employees/${id}`);
  }

  /** Creates an employee from the writable payload fields. */
  create(payload: EmployeePayload): Observable<Employee> {
    return this.http.post<Employee>(`${this.apiBaseUrl}/employees`, payload);
  }

  /** Updates an employee by id with the writable payload fields. */
  update(id: string, payload: EmployeePayload): Observable<Employee> {
    return this.http.put<Employee>(`${this.apiBaseUrl}/employees/${id}`, payload);
  }

  /** Deletes an employee by id (SOP2 only on the server). */
  remove(id: string): Observable<Record<string, never>> {
    return this.http.delete<Record<string, never>>(`${this.apiBaseUrl}/employees/${id}`);
  }
}
