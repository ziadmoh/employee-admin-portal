import { Directionality } from '@angular/cdk/bidi';
import { Dialog } from '@angular/cdk/dialog';
import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialogRef } from '@angular/material/dialog';

/**
 * Keeps an open Material dialog in step with runtime language switches.
 *
 * Overlays read the root direction only when they open. Call this from the
 * constructor of a dialog component: on every root direction change it looks the
 * dialog up by id through the public CDK Dialog API and updates its OverlayRef,
 * so the pane's dir attribute (and everything styled from it) flips while the
 * dialog stays open. It lives in the dialog's own chunk, so the dialog code stays
 * out of the initial bundle.
 */
export function syncDialogDirection(): void {
  const dialogId = inject(MatDialogRef).id;
  const dialog = inject(Dialog);
  inject(Directionality)
    .change.pipe(takeUntilDestroyed())
    .subscribe((dir) => {
      const overlayRef = dialog.getDialogById(dialogId)?.overlayRef;
      overlayRef?.setDirection(dir);
      overlayRef?.updatePosition();
    });
}
