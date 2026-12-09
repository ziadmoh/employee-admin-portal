# ADR 0005: RTL via `dir` attribute on `<html>` and CSS logical properties

- **Status:** Accepted (2026-12-08, Step 4.4; overlay option A chosen on evidence from the installed packages, as required by Ziad's conditions)
- **Date:** 2026-12-08

## Context

RTL layout is required on Sign In, the employee list, the drawer sheet and the employee cards. Material (CDK) and Bootstrap 5 both support RTL through the `dir` attribute. Material / CDK overlays (dialog, snackbar) are rendered in `.cdk-overlay-container` at the end of `<body>`, outside the app root, so they do not inherit a `dir` set on an app element.

## Decision

- `LanguageService` (the single owner of the language) sets `<html lang>` and `<html dir>` when the language changes.
- The root container in `app.html` binds `[dir]="language.dir()"` through the CDK `Dir` directive, so components inside the app get the `Dir` instance when they inject `Directionality`.
- Overlays, **option A**: `AppDirectionality` (`src/app/core/i18n/app-directionality.ts`) extends the CDK `Directionality` and is provided as the root `Directionality` with `provideAppDirectionality()` (`useExisting`). `LanguageService` updates it through `setDirection()`, which emits `change` only when the value really changes. Dialogs and snackbars opened without an explicit `direction` then take the current language direction.
- Styles use **CSS logical properties** (`margin-inline-*`, `padding-inline-*`, `inset-inline-*`, `text-align: start/end`) instead of left/right.
- Bootstrap: rely on logical properties / `dir`; add the Bootstrap RTL stylesheet only if a specific Bootstrap rule needs it.
- The web component sets `dir` on its root element inside its Shadow DOM based on its `lang` input, so it mirrors independently of the host page.

## Evidence (installed `@angular/cdk` and `@angular/material` 22.3.2, `node_modules`)

1. `@angular/cdk/fesm2022/_directionality-chunk.mjs` lines 17-62: `Directionality` is a root-provided `@Service` with `valueSignal` (a writable signal), `change` (an `EventEmitter`) and `get value()` reading `valueSignal()`. The constructor (25-34) reads `body.dir || html.dir` **once**; nothing updates it afterwards. `ngOnDestroy()` (35-37) completes `change`. So setting `<html dir>` alone does not update the root instance that overlays read.
2. `@angular/cdk/types/_bidi-module-chunk.d.ts` lines 9-22: public `readonly valueSignal: WritableSignal<Direction>`, `readonly change: EventEmitter<Direction>`, `ngOnDestroy(): void`; a subclass can update the value through the public API.
3. `@angular/cdk/fesm2022/_overlay-module-chunk.mjs`: `createOverlayRef(injector, config)` (2051-2065) calls `injector.get(Directionality)` and sets `overlayConfig.direction = overlayConfig.direction || directionality.value`; `Overlay.create()` (2092-2098) passes its own root injector. `_updateElementDirection()` (936-937) writes `dir` on the overlay **host** element (`_host`, the parent of `.cdk-overlay-pane`, created in 2071-2075); the global position strategy adds `cdk-global-overlay-wrapper` to that host (1885). `getDirection()` (918-924) returns the stored snapshot.
4. `@angular/cdk/fesm2022/dialog.mjs`: CDK `Dialog` (root `@Service`, 675) opens with `createOverlayRef(this._injector, ...)` (476) and `direction: config.direction` (519). The container and content injectors use the root injector as parent (557-558, 579, 609-610), and a `Directionality` override is added only when `config.direction` is set (601-608).
5. `@angular/material/fesm2022/dialog.mjs` 380-424: `MatDialog` (root `@Service`, 514) delegates to CDK `Dialog.open()`.
6. `@angular/material/fesm2022/snack-bar.mjs` 583-585 and 706-727: `MatSnackBar` (root `@Service`, 761) sets `overlayConfig.direction = config.direction` and calls `createOverlayRef(this._injector, ...)`.
7. `@angular/core/types/core.d.ts` 1267-1321: `@Service()` is auto-provided in root by default.

Subclass check: `AppDirectionality` declares no constructor and overrides no member, so it keeps the base constructor, `valueSignal`, `change` and `ngOnDestroy`. A unit test confirms that `change` completes when the root injector is destroyed.

## Verification

- Unit tests (Vitest, jsdom 31): `overlay-direction.spec.ts` opens `MatSnackBar` and `MatDialog` in en → ar → en and checks the `dir` attribute on the overlay host (the parent of `.cdk-overlay-pane`, with `cdk-global-overlay-wrapper`), the computed `direction` of `mat-snack-bar-container` / `mat-dialog-container`, and the `Directionality` injected by the dialog content; a third test documents the known limitation. `app-directionality.spec.ts`, `language.service.spec.ts` and `app.spec.ts` cover the root instance, `change` emissions, the lifecycle and the root `Dir` container.
- Browser (Step 4.4): `<html dir>` and the root container `dir` follow `eap.lang` (en, ar, invalid value). Overlays are not yet opened in the browser because no UI opens them before the proof page.

## Alternatives considered

- **Separate RTL stylesheet / duplicated classes.** Rejected: duplication, easy to drift.
- **`[dir]` binding on each component root.** Rejected for the app (one global `dir` is simpler); used only inside the web component.
- **Option B: pass `direction: language.dir()` on every `open()`.** Not chosen: every call site must remember it, and the evidence shows option A covers MatDialog, MatSnackBar and `Overlay` centrally. It remains the fallback if a future CDK version stops reading the root `Directionality` (the overlay spec would then fail).
- **Mutating the root `Directionality` from outside (casting `value` to writable).** Rejected: in CDK 22 `value` is a getter over `valueSignal`; a subclass with one typed method is explicit and keeps the lifecycle.

## Consequences

- One switch changes direction everywhere.
- Directional icons (arrows, drawer side) need explicit mirroring checks against the PDF figures.
- Known limitations:
  - An overlay that is already open does not flip by itself: its direction is a snapshot taken when it opens (`_overlay-module-chunk.mjs` 2065, 918-924). **Amended 2026-12-09:** dialogs that call `syncDialogDirection()` (`src/app/core/i18n/dialog-direction.ts`, used by `ConfirmDialog`) now flip while open: on each root direction change the helper finds the dialog with the public CDK `Dialog.getDialogById()` and calls `OverlayRef.setDirection()` + `updatePosition()`. Snack bars stay a snapshot: they live 4 seconds, their text is already rendered, and Material exposes no public OverlayRef for them, so syncing them would need private APIs.
  - `MatSnackBar` mirrors `horizontalPosition: 'start' | 'end'` only from `config.direction` (`snack-bar.mjs` 710-712). Without an explicit direction, `start` / `end` resolve as in LTR, so use the default `center` or pass `direction` for start / end snackbars.
  - A CDK / Material upgrade must re-run the overlay spec.
