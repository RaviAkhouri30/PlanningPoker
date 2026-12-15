import { Injectable, type Signal, computed, inject } from '@angular/core';
import { FormControl } from '@angular/forms';
import { Router } from '@angular/router';
import { ViewModel } from '@shared/base/view-model';
import { MY_ROOMS_COMMANDS } from '@shared/constants/routes.constants';
import { TermsService } from '@shared/services/terms.service';
import { mustBeAccepted } from '@shared/validators/accepted.validator';

/**
 * The terms dialog in a room, for a returning guest who hasn't accepted the current version: they
 * accepted an older one, or their rooms date from before PlanningPoker asked (ADR-0018). It holds
 * no state of its own: the terms service decides when it shows.
 */
@Injectable()
export class TermsUpdateViewModel extends ViewModel<never> {
  /** The box in the dialog, never ticked in advance. */
  public readonly control = new FormControl(false, {
    nonNullable: true,
    validators: [mustBeAccepted],
  });

  /** Whether the dialog shows: this browser hasn't accepted the current version. */
  public readonly open: Signal<boolean>;
  /** The terms changed since this browser accepted them (rather than never asked). */
  public readonly outdated: Signal<boolean>;

  private readonly terms = inject(TermsService);
  private readonly router = inject(Router);

  public constructor() {
    super();
    // Assigned here because they read `terms`, a private field declared after the public ones.
    this.open = computed(() => !this.terms.accepted());
    this.outdated = this.terms.outdated;
  }

  /** Accepts the current version, or shows that the box must be ticked first. */
  public accept(): void {
    if (this.control.invalid) {
      this.control.markAsTouched();
      return;
    }
    this.terms.accept();
  }

  /**
   * Leaves the room without accepting, for My rooms: it works without the terms, so the guest can
   * still back up, leave or delete their rooms there.
   */
  public leave(): void {
    void this.router.navigate(MY_ROOMS_COMMANDS);
  }
}
