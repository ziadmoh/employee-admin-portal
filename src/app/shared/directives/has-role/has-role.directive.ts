import {
  Directive,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { Store } from '@ngrx/store';

import type { UserRole } from '@core/auth/auth.models';
import { selectEffectiveRole } from '@features/auth/data-access/store';

/**
 * Structural directive that renders its template when the signed-in role matches.
 * Supports an optional `else` template via `appHasRoleElse`.
 * Uses the effective (least-privilege) role until the session is verified.
 */
@Directive({
  selector: '[appHasRole]',
})
export class HasRoleDirective {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly store = inject(Store);

  /** Role or roles that may see the embedded view. */
  readonly appHasRole = input.required<UserRole | readonly UserRole[]>();

  /** Optional fallback template when the role does not match. */
  readonly appHasRoleElse = input<TemplateRef<unknown> | null>(null);

  private readonly userRole = this.store.selectSignal(selectEffectiveRole);

  /** Which template is rendered now, so unchanged results don't recreate the view. */
  private rendered: TemplateRef<unknown> | null = null;

  constructor() {
    effect(() => {
      const required = this.appHasRole();
      const role = this.userRole();
      const elseTemplate = this.appHasRoleElse();
      const allowedRoles = Array.isArray(required) ? required : [required];
      const allowed = role !== null && allowedRoles.includes(role);

      const next = allowed ? this.templateRef : elseTemplate;
      if (next === this.rendered) {
        return;
      }

      untracked(() => {
        this.viewContainer.clear();
        this.rendered = next;
        if (next) {
          this.viewContainer.createEmbeddedView(next);
        }
      });
    });
  }
}
