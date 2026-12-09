import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import {
  leaveProgressPercent,
  leaveUsedDays,
  ratingFromPerformance,
  EmployeeStatsComponent,
} from './employee-stats';
import type { EmployeeStats } from './employee-stats.model';

const SAMPLE_EMPLOYEE: EmployeeStats = {
  name: 'Ahmed Mohamed',
  performance: { score: 87, rating: 'Excellent' },
  annualLeave: { total: 21, used: 8, remaining: 13 },
  attendancePercentage: 96,
};

@Component({
  selector: 'app-employee-stats-host',
  imports: [EmployeeStatsComponent],
  template: `
    <app-employee-stats [employee]="employee" [lang]="lang" (cardClick)="lastCard = $event" />
  `,
})
class EmployeeStatsHost {
  employee: EmployeeStats | null = { ...SAMPLE_EMPLOYEE };
  lang: 'en' | 'ar' = 'en';
  lastCard: string | null = null;
}

describe('EmployeeStatsComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeStatsHost, EmployeeStatsComponent],
    }).compileComponents();
  });

  function shadowOf(host: HTMLElement): ShadowRoot {
    const root = host.querySelector('app-employee-stats');
    const shadow = root?.shadowRoot;
    expect(shadow).toBeTruthy();
    return shadow!;
  }

  function cardTexts(host: HTMLElement): string[] {
    return Array.from(shadowOf(host).querySelectorAll('.employee-stats__card')).map((card) =>
      (card.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  it('renders the three cards with values', async () => {
    const fixture = TestBed.createComponent(EmployeeStatsHost);
    fixture.detectChanges();
    await fixture.whenStable();

    const texts = cardTexts(fixture.nativeElement);
    expect(texts).toHaveLength(3);
    expect(texts[0]).toContain('Performance');
    expect(texts[0]).toContain('87');
    expect(texts[0]).toContain('/100');
    expect(texts[0]).toContain('Excellent');
    expect(texts[1]).toContain('Annual leave');
    expect(texts[1]).toContain('13');
    expect(texts[1]).toContain('21');
    expect(texts[1]).toContain('of 21 days left');
    expect(texts[2]).toContain('Attendance %');
    expect(texts[2]).toContain('96%');
    expect(texts[2]).toContain('Excellent attendance');
  });

  it('exposes a performance ring with aria-label and dash offset', async () => {
    const fixture = TestBed.createComponent(EmployeeStatsHost);
    fixture.detectChanges();
    await fixture.whenStable();

    const shadow = shadowOf(fixture.nativeElement);
    const ring = shadow.querySelector('.employee-stats__ring');
    expect(ring?.getAttribute('role')).toBe('img');
    expect(ring?.getAttribute('aria-label')).toBe('Performance 87 out of 100');

    const valueCircle = shadow.querySelector('.employee-stats__ring-value');
    const circumference = Number(valueCircle?.getAttribute('stroke-dasharray'));
    const dashOffset = Number(valueCircle?.getAttribute('stroke-dashoffset'));
    expect(circumference).toBeCloseTo(2 * Math.PI * 18, 5);
    expect(dashOffset).toBeCloseTo(circumference * (1 - 0.87), 5);
  });

  it('uses Arabic labels and dir="rtl" when lang is ar', async () => {
    const fixture = TestBed.createComponent(EmployeeStatsHost);
    fixture.componentInstance.lang = 'ar';
    fixture.detectChanges();
    await fixture.whenStable();

    const hostEl = fixture.nativeElement.querySelector('app-employee-stats') as HTMLElement;
    expect(hostEl.getAttribute('dir')).toBe('rtl');
    expect(hostEl.getAttribute('lang')).toBe('ar');

    const texts = cardTexts(fixture.nativeElement);
    expect(texts[0]).toContain('الأداء');
    expect(texts[0]).toContain('ممتاز');
    expect(texts[1]).toContain('الإجازة السنوية');
    expect(texts[2]).toContain('نسبة الحضور');
    expect(texts[2]).toContain('حضور ممتاز');

    const ring = shadowOf(fixture.nativeElement).querySelector('.employee-stats__ring');
    expect(ring?.getAttribute('aria-label')).toBe('الأداء 87 من 100');
  });

  it('derives performance badges at 49/50/70/85 boundaries', () => {
    expect(ratingFromPerformance(49)).toBe('Needs improvement');
    expect(ratingFromPerformance(50)).toBe('Fair');
    expect(ratingFromPerformance(69)).toBe('Fair');
    expect(ratingFromPerformance(70)).toBe('Good');
    expect(ratingFromPerformance(84)).toBe('Good');
    expect(ratingFromPerformance(85)).toBe('Excellent');
  });

  it('renders the derived Fair badge instead of the API rating string', async () => {
    const fixture = TestBed.createComponent(EmployeeStatsHost);
    fixture.componentInstance.employee = {
      ...fixture.componentInstance.employee!,
      performance: { score: 50, rating: 'Legendary' },
    };
    fixture.detectChanges();
    await fixture.whenStable();

    const texts = cardTexts(fixture.nativeElement);
    expect(texts[0]).toContain('Fair');
    expect(texts[0]).not.toContain('Legendary');
  });

  it('clamps leave progress against the 21-day allowance', () => {
    expect(leaveUsedDays(13)).toBe(8);
    expect(leaveProgressPercent(13)).toBeCloseTo((8 / 21) * 100, 5);
    expect(leaveUsedDays(25)).toBe(0);
    expect(leaveProgressPercent(25)).toBe(0);
    expect(leaveUsedDays(0)).toBe(21);
    expect(leaveProgressPercent(0)).toBe(100);
  });

  it('shows attendance captions for the 90/75 thresholds', async () => {
    const cases: [number, string][] = [
      [90, 'Excellent attendance'],
      [75, 'Good attendance'],
      [74, 'Low attendance'],
    ];
    for (const [attendancePercentage, caption] of cases) {
      // A fresh fixture per case: the host input is a plain field (no signal).
      const fixture = TestBed.createComponent(EmployeeStatsHost);
      fixture.componentInstance.employee = { ...SAMPLE_EMPLOYEE, attendancePercentage };
      fixture.detectChanges();
      await fixture.whenStable();
      expect(cardTexts(fixture.nativeElement)[2]).toContain(caption);
      fixture.destroy();
    }
  });

  it('emits cardClick with the right card id', async () => {
    const fixture = TestBed.createComponent(EmployeeStatsHost);
    fixture.detectChanges();
    await fixture.whenStable();

    const hostEl = fixture.debugElement.query(By.css('app-employee-stats'));
    const shadowRoot = hostEl.nativeElement.shadowRoot as ShadowRoot;
    const buttons = shadowRoot.querySelectorAll('button.employee-stats__card');
    expect(buttons).toHaveLength(3);

    (buttons[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.lastCard).toBe('annualLeave');

    (buttons[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.lastCard).toBe('performance');

    (buttons[2] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.lastCard).toBe('attendance');
  });

  it('parses a JSON string employee value via the input transform', async () => {
    const fixture = TestBed.createComponent(EmployeeStatsComponent);
    fixture.componentRef.setInput('employee', JSON.stringify(SAMPLE_EMPLOYEE));
    fixture.componentRef.setInput('lang', 'en');
    fixture.detectChanges();
    await fixture.whenStable();

    const shadow = fixture.nativeElement.shadowRoot as ShadowRoot;
    const texts = Array.from(shadow.querySelectorAll('.employee-stats__card')).map((card) =>
      (card.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
    expect(texts).toHaveLength(3);
    expect(texts[0]).toContain('87');
    expect(texts[1]).toContain('13');
    expect(texts[2]).toContain('96%');
  });

  it('treats invalid JSON as null and shows the empty state', async () => {
    const fixture = TestBed.createComponent(EmployeeStatsComponent);
    fixture.componentRef.setInput('employee', '{not-valid-json');
    fixture.componentRef.setInput('lang', 'en');
    fixture.detectChanges();
    await fixture.whenStable();

    const shadow = fixture.nativeElement.shadowRoot as ShadowRoot;
    expect(shadow.querySelectorAll('.employee-stats__card')).toHaveLength(0);
    expect((shadow.querySelector('.employee-stats__empty')?.textContent ?? '').trim()).toBe(
      'No data',
    );
  });

  it('treats data with missing or wrong fields as null and shows the empty state', async () => {
    const fixture = TestBed.createComponent(EmployeeStatsComponent);
    fixture.componentRef.setInput('lang', 'en');
    const shadow = (): ShadowRoot => fixture.nativeElement.shadowRoot as ShadowRoot;

    for (const value of [
      '{}',
      '{"performance":{"score":80}}',
      '{"performance":{"score":"80","rating":"Good"},"annualLeave":{"total":21,"used":1,"remaining":20},"attendancePercentage":90}',
      { performance: { score: 80, rating: 'Good' } },
    ]) {
      fixture.componentRef.setInput('employee', value);
      fixture.detectChanges();
      await fixture.whenStable();

      expect(shadow().querySelectorAll('.employee-stats__card')).toHaveLength(0);
      expect((shadow().querySelector('.employee-stats__empty')?.textContent ?? '').trim()).toBe(
        'No data',
      );
    }
  });

  it('shows the empty state when employee is null', async () => {
    const fixture = TestBed.createComponent(EmployeeStatsComponent);
    fixture.componentRef.setInput('employee', null);
    fixture.componentRef.setInput('lang', 'en');
    fixture.detectChanges();
    await fixture.whenStable();

    const shadow = fixture.nativeElement.shadowRoot as ShadowRoot;
    const empty = () => (shadow.querySelector('.employee-stats__empty')?.textContent ?? '').trim();
    expect(shadow.querySelectorAll('.employee-stats__card')).toHaveLength(0);
    expect(empty()).toBe('No data');

    fixture.componentRef.setInput('lang', 'ar');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(empty()).toBe('لا توجد بيانات');
  });

  it('falls back to English for unknown lang values', async () => {
    const fixture = TestBed.createComponent(EmployeeStatsComponent);
    fixture.componentRef.setInput('employee', SAMPLE_EMPLOYEE);
    fixture.componentRef.setInput('lang', 'fr');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.getAttribute('lang')).toBe('en');
    expect(fixture.nativeElement.getAttribute('dir')).toBe('ltr');
    const shadow = fixture.nativeElement.shadowRoot as ShadowRoot;
    expect(shadow.textContent).toContain('Performance');
  });
});
