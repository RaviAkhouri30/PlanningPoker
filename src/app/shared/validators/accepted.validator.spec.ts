import { FormControl } from '@angular/forms';
import { mustBeAccepted } from './accepted.validator';

describe('mustBeAccepted', () => {
  it('should pass only when the box is ticked', () => {
    expect(mustBeAccepted(new FormControl(true))).toBeNull();
    expect(mustBeAccepted(new FormControl(false))).not.toBeNull();
  });
});
