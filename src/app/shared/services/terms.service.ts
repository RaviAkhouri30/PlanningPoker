import { Service, type Signal, computed, inject, signal } from '@angular/core';
import { IPreferenceStore } from '@core/interfaces/i-preference-store';
import { TERMS_VERSION } from '@shared/constants/legal.constants';
import { TERMS_STORAGE_KEY } from '@shared/constants/local-data.constants';

/**
 * Remembers, in this browser, which version of the terms and privacy policy the guest accepted.
 * A new `TERMS_VERSION` asks everyone again (ADR-0018).
 */
@Service()
export class TermsService {
  /** This browser accepted the current version. */
  public readonly accepted: Signal<boolean>;
  /** This browser accepted an older version: the terms changed since. */
  public readonly outdated: Signal<boolean>;

  private readonly preferences = inject(IPreferenceStore);
  private readonly version = signal(this.preferences.read(TERMS_STORAGE_KEY));

  public constructor() {
    // Assigned here because they read `version`, a private field declared after the public ones.
    this.accepted = computed(() => this.version() === TERMS_VERSION);
    this.outdated = computed(() => this.version() !== null && !this.accepted());
  }

  /** Records that the current version was accepted. */
  public accept(): void {
    this.version.set(TERMS_VERSION);
    this.preferences.write(TERMS_STORAGE_KEY, TERMS_VERSION);
  }
}
