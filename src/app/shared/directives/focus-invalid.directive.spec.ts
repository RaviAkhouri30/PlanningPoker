import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TextValidators } from '@shared/validators/text.validators';
import { mustBeAccepted } from '@shared/validators/accepted.validator';
import { FocusInvalidDirective } from './focus-invalid.directive';

@Component({
  selector: 'app-focus-probe',
  imports: [ReactiveFormsModule, FocusInvalidDirective],
  template: `<form appFocusInvalid [formGroup]="form" (ngSubmit)="(0)">
    <input id="first" formControlName="first" />
    <input id="second" type="checkbox" formControlName="second" />
  </form>`,
})
class FocusProbeComponent {
  public readonly form = new FormGroup({
    first: new FormControl('ok', { nonNullable: true, validators: [TextValidators.notBlank] }),
    second: new FormControl(false, { nonNullable: true, validators: [mustBeAccepted] }),
  });
}

describe('FocusInvalidDirective', () => {
  let fixture: ComponentFixture<FocusProbeComponent>;

  function submit(): HTMLElement {
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    return element;
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(FocusProbeComponent);
    fixture.detectChanges();
  });

  it('should focus the first invalid control when the form is submitted', () => {
    submit();

    expect(document.activeElement?.id).toBe('second');
  });

  it('should scroll the control to the middle when the browser can', () => {
    const scroll = vi.fn();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('#second')!.scrollIntoView =
      scroll;

    submit();

    expect(scroll).toHaveBeenCalledWith({ block: 'center' });
  });

  it('should leave the focus alone when every control is valid', () => {
    fixture.componentInstance.form.controls.second.setValue(true);
    fixture.detectChanges();
    (document.activeElement as HTMLElement | null)?.blur();

    submit();

    expect(document.activeElement).toBe(document.body);
  });
});
