import { Service, type Signal, computed, inject, signal } from '@angular/core';
import { IPreferenceStore } from '@core/interfaces/i-preference-store';
import { TERMS_VERSION } from '@shared/constants/legal.constants';
import { TERMS_STORAGE_KEY } from '@shared/constants/local-data.constants';

/**
 * Whether the terms and the privacy policy were accepted in this browser. Nobody is signed in as a
 * guest before that: the create form, the code form and the join page all ask first. Accepting is
 * remembered per version, so a change to the terms asks again.
 */
@Service()
export class TermsService {
  /** The current version was accepted. */
  public readonly accepted: Signal<boolean>;

  private readonly preferences = inject(IPreferenceStore);
  private readonly version = signal(this.preferences.read(TERMS_STORAGE_KEY));

  public constructor() {
    // Assigned here because it reads `version`, a private field declared after the public one.
    this.accepted = computed(() => this.version() === TERMS_VERSION);
  }

  /** Remembers that the current version was accepted. */
  public accept(): void {
    this.version.set(TERMS_VERSION);
    this.preferences.write(TERMS_STORAGE_KEY, TERMS_VERSION);
  }
}
