import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Same email rule as the mock API: local@domain with a dot in the domain. */
export const EMPLOYEE_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Optional leading +, then digits / spaces / dashes / parentheses (character class). */
export const EMPLOYEE_PHONE_PATTERN = /^\+?[0-9 ()-]+$/;

/** Like `Validators.required`, but a value of only spaces also counts as empty (values are trimmed on submit). */
export const employeeRequiredValidator: ValidatorFn = (
  control: AbstractControl<string>,
): ValidationErrors | null =>
  typeof control.value === 'string' && control.value.trim() !== '' ? null : { required: true };

/** Validates email against the mock API pattern (empty values left to `Validators.required`). */
export const employeeEmailValidator: ValidatorFn = (
  control: AbstractControl<string>,
): ValidationErrors | null => {
  const value = control.value;
  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }

  return EMPLOYEE_EMAIL_PATTERN.test(value.trim()) ? null : { email: true };
};

/**
 * Validates phone: optional leading +, allowed separators, and 7–15 digits
 * (empty values left to `Validators.required`).
 */
export const employeePhoneValidator: ValidatorFn = (
  control: AbstractControl<string>,
): ValidationErrors | null => {
  const value = control.value;
  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }

  const trimmed = value.trim();
  if (!EMPLOYEE_PHONE_PATTERN.test(trimmed)) {
    return { phone: true };
  }

  const digitCount = trimmed.replace(/\D/g, '').length;
  return digitCount >= 7 && digitCount <= 15 ? null : { phone: true };
};
