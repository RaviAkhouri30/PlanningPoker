import { type ValidatorFn, Validators } from '@angular/forms';

/** The box must be ticked. Wraps Angular's own check so it can be passed around unbound. */
export const mustBeAccepted: ValidatorFn = (control) => Validators.requiredTrue(control);
