import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { type FormControl, ReactiveFormsModule } from '@angular/forms';
import { TermsCheckComponent } from '@shared/components/terms-check/terms-check.component';
import { FocusInvalidDirective } from '@shared/directives/focus-invalid.directive';
import { LANDING_MESSAGES } from '../../models/landing-messages.constants';

/** The closing band: the same name field and terms box as the hero, and "Create room". */
@Component({
  selector: 'app-closing-cta',
  imports: [ReactiveFormsModule, TermsCheckComponent, FocusInvalidDirective],
  templateUrl: './closing-cta.component.html',
  styleUrl: './closing-cta.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClosingCtaComponent {
  /** The hero's name control, shared so both fields stay in step. */
  public readonly name = input.required<FormControl<string>>();
  /** The hero's terms control, shared in the same way. */
  public readonly terms = input.required<FormControl<boolean>>();
  /** A room is being created. */
  public readonly creating = input(false);
  /** Why the last try to create a room failed, or `null`. */
  public readonly createError = input<string | null>(null);
  /** Asked to create the room. */
  public readonly create = output();

  /** "Try again" after a failed try, so the button says what pressing it does now. */
  protected readonly buttonLabel = computed(() =>
    this.createError() === null ? LANDING_MESSAGES.ctaLabel : LANDING_MESSAGES.retryLabel,
  );

  /** The field has no form group (it shares the hero's control), so the page submit is stopped here. */
  protected submit(event: Event): void {
    event.preventDefault();
    this.create.emit();
  }
}
