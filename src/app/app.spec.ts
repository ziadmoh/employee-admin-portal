import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { API_BASE_URL, DEFAULT_API_BASE_URL } from '@core/config/api.config';

import { App } from './app';
import { appConfig } from './app.config';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render a router-outlet', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
  });
});

describe('API_BASE_URL', () => {
  it('defaults to the local mock API URL', () => {
    TestBed.configureTestingModule({});
    expect(TestBed.inject(API_BASE_URL)).toBe('http://localhost:3000');
  });

  it('is provided by the app config with the default mock API URL', () => {
    TestBed.configureTestingModule({ providers: [appConfig.providers] });
    expect(TestBed.inject(API_BASE_URL)).toBe(DEFAULT_API_BASE_URL);
  });
});
