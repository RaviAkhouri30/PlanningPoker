import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BaseComponent } from '@shared/base/base-component';
import { TermsCheckComponent } from '@shared/components/terms-check/terms-check.component';
import { TERMS_UPDATED } from '@shared/constants/legal.constants';
import { ModalDirective } from '@shared/directives/modal.directive';
import { TermsUpdateViewModel } from './terms-update.view-model';

/**
 * Asks a returning guest to accept the current terms before they use the room behind it. It can't
 * be dismissed: the only ways out are to accept or to leave for My rooms (ADR-0018).
 */
@Component({
  selector: 'app-terms-update-dialog',
  imports: [ModalDirective, TermsCheckComponent],
  templateUrl: './terms-update-dialog.component.html',
  styleUrl: './terms-update-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [TermsUpdateViewModel],
})
export class TermsUpdateDialogComponent extends BaseComponent<never> {
  protected override readonly model = inject(TermsUpdateViewModel);
  protected readonly updated = TERMS_UPDATED;

  /** Escape would close a native modal; this one must be answered, so it stays open. */
  protected stayOpen(event: Event): void {
    event.preventDefault();
  }

  /** A single control has no form group, so the page submit is stopped here. */
  protected submit(event: Event): void {
    event.preventDefault();
    this.model.accept();
  }
}
