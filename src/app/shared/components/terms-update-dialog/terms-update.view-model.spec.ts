import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { IPreferenceStore } from '@core/interfaces/i-preference-store';
import { TERMS_STORAGE_KEY } from '@shared/constants/local-data.constants';
import { TermsService } from '@shared/services/terms.service';
import { acceptTerms, testBackendProviders } from '@shared/testing/test-backend';
import { TermsUpdateViewModel } from './terms-update.view-model';

describe('TermsUpdateViewModel', () => {
  function create(): TermsUpdateViewModel {
    return TestBed.inject(TermsUpdateViewModel);
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...testBackendProviders(), provideRouter([]), TermsUpdateViewModel],
    });
  });

  it('should open, as terms that changed, when this browser accepted an older version', () => {
    TestBed.inject(IPreferenceStore).write(TERMS_STORAGE_KEY, '2020-01-01');

    const model = create();

    expect(model.open()).toBe(true);
    expect(model.outdated()).toBe(true);
  });

  it('should stay closed when this browser accepted the current version', () => {
    acceptTerms();

    expect(create().open()).toBe(false);
  });

  it('should explain the missing tick and accept nothing when the box is not ticked', () => {
    const model = create();

    model.accept();

    expect(model.control.touched).toBe(true);
    expect(TestBed.inject(TermsService).accepted()).toBe(false);
  });

  it('should accept the current version and close when the box is ticked', () => {
    const model = create();
    model.control.setValue(true);

    model.accept();

    expect(TestBed.inject(TermsService).accepted()).toBe(true);
    expect(model.open()).toBe(false);
  });

  it('should leave for My rooms without accepting', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    create().leave();

    expect(navigate).toHaveBeenCalledWith(['/', 'rooms']);
    expect(TestBed.inject(TermsService).accepted()).toBe(false);
  });
});
