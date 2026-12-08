import { InjectionToken } from '@angular/core';

/** Default base URL of the local mock API. */
export const DEFAULT_API_BASE_URL = 'http://localhost:3000';

/**
 * Base URL used for every mock API request.
 * Defaults to {@link DEFAULT_API_BASE_URL}; can be overridden in providers (e.g. in tests).
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => DEFAULT_API_BASE_URL,
});
