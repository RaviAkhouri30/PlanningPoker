import { TestBed } from '@angular/core/testing';
import { IPreferenceStore } from '@core/interfaces/i-preference-store';
import { TERMS_VERSION } from '@shared/constants/legal.constants';
import { TERMS_STORAGE_KEY } from '@shared/constants/local-data.constants';
import { testBackendProviders } from '@shared/testing/test-backend';
import { TermsService } from './terms.service';

describe('TermsService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: testBackendProviders() });
  });

  it('should not be accepted before anyone has ticked the box', () => {
    expect(TestBed.inject(TermsService).accepted()).toBe(false);
  });

  it('should remember the version when the terms are accepted', () => {
    const terms = TestBed.inject(TermsService);

    terms.accept();

    expect(terms.accepted()).toBe(true);
    expect(TestBed.inject(IPreferenceStore).read(TERMS_STORAGE_KEY)).toBe(TERMS_VERSION);
  });

  it('should ask again when an older version was accepted', () => {
    TestBed.inject(IPreferenceStore).write(TERMS_STORAGE_KEY, '2020-01-01');

    expect(TestBed.inject(TermsService).accepted()).toBe(false);
  });

  it('should be outdated when an older version was accepted', () => {
    TestBed.inject(IPreferenceStore).write(TERMS_STORAGE_KEY, '2020-01-01');

    expect(TestBed.inject(TermsService).outdated()).toBe(true);
  });

  it('should not be outdated when nothing was ever accepted', () => {
    expect(TestBed.inject(TermsService).outdated()).toBe(false);
  });

  it('should not be outdated once the current version is accepted', () => {
    TestBed.inject(IPreferenceStore).write(TERMS_STORAGE_KEY, '2020-01-01');
    const terms = TestBed.inject(TermsService);

    terms.accept();

    expect(terms.outdated()).toBe(false);
  });
});
