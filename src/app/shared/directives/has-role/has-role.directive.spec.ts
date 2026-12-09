import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MockStore, provideMockStore } from '@ngrx/store/testing';

import { selectEffectiveRole } from '@features/auth/data-access/store';

import { HasRoleDirective } from './has-role.directive';

@Component({
  template: `
    <p *appHasRole="'SOP2'" class="allowed">Visible for SOP2</p>
    <ng-template #denied>
      <p class="denied">Denied</p>
    </ng-template>
    <p *appHasRole="'SOP2'; else denied" class="gated">Gated</p>
  `,
  imports: [HasRoleDirective],
})
class HostWithElseComponent {}

@Component({
  template: `<p *appHasRole="roles" class="multi">Multi</p>`,
  imports: [HasRoleDirective],
})
class HostWithRolesInputComponent {
  roles: 'SOP1' | 'SOP2' | readonly ('SOP1' | 'SOP2')[] = 'SOP1';
}

describe('HasRoleDirective', () => {
  let store: MockStore;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostWithElseComponent, HostWithRolesInputComponent],
      providers: [
        provideMockStore({
          selectors: [{ selector: selectEffectiveRole, value: 'SOP1' }],
        }),
      ],
    }).compileComponents();

    store = TestBed.inject(MockStore);
  });

  afterEach(() => {
    store.resetSelectors();
  });

  it('renders for a matching role and hides for another role', async () => {
    store.overrideSelector(selectEffectiveRole, 'SOP2');
    store.refreshState();

    const fixture = TestBed.createComponent(HostWithElseComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.allowed')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.gated')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.denied')).toBeNull();

    store.overrideSelector(selectEffectiveRole, 'SOP1');
    store.refreshState();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.allowed')).toBeNull();
    expect(fixture.nativeElement.querySelector('.gated')).toBeNull();
  });

  it('renders the else template when the role does not match', async () => {
    store.overrideSelector(selectEffectiveRole, 'SOP1');
    store.refreshState();

    const fixture = TestBed.createComponent(HostWithElseComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.denied')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.gated')).toBeNull();
  });

  it('updates the view when the role changes', async () => {
    store.overrideSelector(selectEffectiveRole, 'SOP1');
    store.refreshState();

    const fixture = TestBed.createComponent(HostWithElseComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.allowed')).toBeNull();

    store.overrideSelector(selectEffectiveRole, 'SOP2');
    store.refreshState();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.allowed')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.denied')).toBeNull();
  });

  it('accepts a readonly array of roles', async () => {
    store.overrideSelector(selectEffectiveRole, 'SOP2');
    store.refreshState();

    const fixture = TestBed.createComponent(HostWithRolesInputComponent);
    fixture.componentInstance.roles = ['SOP1', 'SOP2'] as const;
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.multi')).not.toBeNull();
  });
});
