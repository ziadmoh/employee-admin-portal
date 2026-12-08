import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import { API_BASE_URL } from '@core/config/api.config';
import type { Session } from '@core/auth/auth.models';

/** Credentials accepted by `POST /login`. */
export interface LoginRequest {
  readonly username: string;
  readonly password: string;
}

/**
 * HTTP client for authentication endpoints on the mock API.
 */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  /** Signs in with username and password; returns a session on success. */
  login(request: LoginRequest): Observable<Session> {
    return this.http.post<Session>(`${this.apiBaseUrl}/login`, request);
  }
}
