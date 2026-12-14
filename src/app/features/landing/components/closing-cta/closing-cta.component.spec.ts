import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { TextValidators } from '@shared/validators/text.validators';
import { ClosingCtaComponent } from './closing-cta.component';

describe('ClosingCtaComponent', () => {
  it('should create on submit and explain a missing name', () => {
    const name = new FormControl('', { nonNullable: true, validators: [TextValidators.notBlank] });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ClosingCtaComponent);
    fixture.componentRef.setInput('name', name);
    fixture.componentRef.setInput('terms', new FormControl(false, { nonNullable: true }));
    fixture.componentRef.setInput('asksTerms', true);
    const create = vi.fn();
    fixture.componentInstance.create.subscribe(create);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    name.markAsTouched();
    fixture.detectChanges();

    expect(create).toHaveBeenCalled();
    expect(element.querySelector('[role="alert"]')).not.toBeNull();
    expect(element.querySelector('#cta-terms')).not.toBeNull();
  });
});
