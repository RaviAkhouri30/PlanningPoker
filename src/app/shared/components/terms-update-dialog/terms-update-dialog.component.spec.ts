import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IPreferenceStore } from '@core/interfaces/i-preference-store';
import { TERMS_STORAGE_KEY } from '@shared/constants/local-data.constants';
import { TermsService } from '@shared/services/terms.service';
import { acceptTerms, testBackendProviders } from '@shared/testing/test-backend';
import { TermsUpdateDialogComponent } from './terms-update-dialog.component';

describe('TermsUpdateDialogComponent', () => {
  let fixture: ComponentFixture<TermsUpdateDialogComponent>;

  function render(): HTMLElement {
    fixture = TestBed.createComponent(TermsUpdateDialogComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [...testBackendProviders(), provideRouter([])] });
  });

  it('should say the terms changed when an older version was accepted', () => {
    TestBed.inject(IPreferenceStore).write(TERMS_STORAGE_KEY, '2020-01-01');

    const element = render();

    expect(element.querySelector('dialog')?.hasAttribute('open')).toBe(true);
    expect(element.querySelector('h2')?.textContent).toContain('updated our terms');
  });

  it('should ask a guest whose rooms predate the terms to accept them', () => {
    expect(render().querySelector('h2')?.textContent).toContain('Please accept our terms');
  });

  it('should show nothing once the current version is accepted', () => {
    acceptTerms();

    expect(render().querySelector('form')).toBeNull();
  });

  it('should accept the terms when the ticked form is submitted', () => {
    const element = render();
    element.querySelector<HTMLInputElement>('#terms-update')?.click();

    element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    expect(TestBed.inject(TermsService).accepted()).toBe(true);
    expect(element.querySelector('form')).toBeNull();
  });

  it('should stay open when Escape asks to cancel it', () => {
    const cancel = new Event('cancel', { cancelable: true });

    render().querySelector('dialog')?.dispatchEvent(cancel);

    expect(cancel.defaultPrevented).toBe(true);
  });
});
