import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { TermsCheckComponent } from './terms-check.component';

describe('TermsCheckComponent', () => {
  let fixture: ComponentFixture<TermsCheckComponent>;
  const control = new FormControl(false, { nonNullable: true });

  function render(): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(TermsCheckComponent);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('idPrefix', 'terms');
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should start unticked and link to both documents', () => {
    const element = render();

    expect(element.querySelector<HTMLInputElement>('#terms')?.checked).toBe(false);
    expect([...element.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual([
      '/terms',
      '/privacy',
    ]);
  });

  it('should set the control when the box is ticked', () => {
    render().querySelector<HTMLInputElement>('#terms')?.click();

    expect(control.value).toBe(true);
  });

  it('should explain the missing tick when asked to', () => {
    const element = render();
    expect(element.querySelector('#terms-error')).toBeNull();

    fixture.componentRef.setInput('showError', true);
    fixture.detectChanges();

    expect(element.querySelector('#terms-error')?.textContent).toContain('accept the terms');
    expect(element.classList).toContain('is-invalid');
  });
});
