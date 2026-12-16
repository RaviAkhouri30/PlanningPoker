import { type AbstractControl, type ValidationErrors, type ValidatorFn } from '@angular/forms';

/** A leading minus: the hyphen-minus people type, or the minus sign some keyboards and pastes give. */
const MINUS_SIGNS = /^[-\u2212]/;

/** Fails with `blank` when the value is empty or only spaces. */
const notBlank: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  String(control.value ?? '').trim() === '' ? { blank: true } : null;

/**
 * @param max Most characters allowed, after trimming.
 * @returns A validator failing with `tooLong` above `max`.
 */
function maxTrimmed(max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    String(control.value ?? '').trim().length > max ? { tooLong: { max } } : null;
}

/**
 * Fails with `negative` when the value starts with a minus sign (ASCII or U+2212), after trimming.
 * An estimate is free text (`XL`, `?`, `13`), so this rules out negative numbers without asking
 * for a number. `firestore.rules` refuses the same values.
 */
const notNegative: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  MINUS_SIGNS.test(String(control.value ?? '').trim()) ? { negative: true } : null;

/** Validators for the free-text fields. */
export const TextValidators = { notBlank, maxTrimmed, notNegative } as const;
