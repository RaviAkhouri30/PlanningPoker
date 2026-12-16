import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { TextValidators } from '@shared/validators/text.validators';
import { LANDING_MESSAGES } from '../../models/landing-messages.constants';
import { ClosingCtaComponent } from './closing-cta.component';

describe('ClosingCtaComponent', () => {
  it('should create on submit and explain a missing name', () => {
    const name = new FormControl('', { nonNullable: true, validators: [TextValidators.notBlank] });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ClosingCtaComponent);
    fixture.componentRef.setInput('name', name);
    fixture.componentRef.setInput('terms', new FormControl(false, { nonNullable: true }));
    const create = vi.fn();
    fixture.componentInstance.create.subscribe(create);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    name.markAsTouched();
    fixture.detectChanges();

    expect(create).toHaveBeenCalled();
    expect(element.querySelector('.cta__error')).not.toBeNull();
    expect(element.querySelector('#cta-terms')).not.toBeNull();
  });

  it('should show why creating failed and offer to try again when a try failed', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ClosingCtaComponent);
    fixture.componentRef.setInput('name', new FormControl('Alex', { nonNullable: true }));
    fixture.componentRef.setInput('terms', new FormControl(true, { nonNullable: true }));
    fixture.componentRef.setInput('createError', LANDING_MESSAGES.createRefused);

    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      LANDING_MESSAGES.createRefused,
    );
    expect(element.querySelector('button')?.textContent.trim()).toBe(LANDING_MESSAGES.retryLabel);
  });
});
