import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { EmployeeStatsComponent } from './employee-stats';
import type { EmployeeStats } from './employee-stats.model';

@Component({
  selector: 'app-employee-stats-host',
  imports: [EmployeeStatsComponent],
  template: `
    <app-employee-stats [employee]="employee" [lang]="lang" (cardClick)="lastCard = $event" />
  `,
})
class EmployeeStatsHost {
  employee: EmployeeStats = {
    name: 'Ahmed Mohamed',
    performance: { score: 87, rating: 'Excellent' },
    annualLeave: { total: 21, used: 8, remaining: 13 },
    attendancePercentage: 96,
  };
  lang: 'en' | 'ar' = 'en';
  lastCard: string | null = null;
}

describe('EmployeeStatsComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeStatsHost],
    }).compileComponents();
  });

  function cardTexts(host: HTMLElement): string[] {
    const root = host.querySelector('app-employee-stats');
    const shadow = root?.shadowRoot;
    expect(shadow).toBeTruthy();
    return Array.from(shadow!.querySelectorAll('.employee-stats__card')).map((card) =>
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
    expect(texts[1]).toContain('8');
    expect(texts[2]).toContain('Attendance');
    expect(texts[2]).toContain('96%');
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
    expect(texts[2]).toContain('الحضور');
  });

  it('shows an unknown rating as-is', async () => {
    const fixture = TestBed.createComponent(EmployeeStatsHost);
    fixture.componentInstance.employee = {
      ...fixture.componentInstance.employee,
      performance: { score: 50, rating: 'Legendary' },
    };
    fixture.detectChanges();
    await fixture.whenStable();

    const texts = cardTexts(fixture.nativeElement);
    expect(texts[0]).toContain('Legendary');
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
});
