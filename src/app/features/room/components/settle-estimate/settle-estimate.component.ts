import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { IconComponent } from '@shared/components/icon/icon.component';
import { LIMITS } from '@shared/constants/limits.constants';
import { IconName } from '@shared/enums/icon-name.enum';
import { TextValidators } from '@shared/validators/text.validators';
import { type IQuickPick } from '../../models/quick-picks';

/**
 * The moderator's decision, inside the mat after the flip: an "Other value" field, Accept (named
 * for what it will save: the typed value, or else the median) and Vote again, with quick picks
 * that fill the field. One form: Enter in the field accepts.
 */
@Component({
  selector: 'app-settle-estimate',
  imports: [ReactiveFormsModule, IconComponent],
  templateUrl: './settle-estimate.component.html',
  styleUrl: './settle-estimate.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettleEstimateComponent {
  /** What Accept saves while the field is empty: the median's card, if any vote was a number. */
  public readonly suggested = input<string | null>(null);
  /** The values one tap puts in the field. */
  public readonly picks = input<readonly IQuickPick[]>([]);

  /** Settle on this estimate. */
  public readonly accept = output<string>();
  /** Vote on the same story again. */
  public readonly voteAgain = output();

  protected readonly field = new FormControl('', {
    nonNullable: true,
    validators: [TextValidators.maxTrimmed(LIMITS.estimate), TextValidators.notNegative],
  });
  /** The form's group, so `ngSubmit` (Enter in the field, or Accept) reaches `submit()`. */
  protected readonly form = new FormGroup({ value: this.field });
  /** The field's text, as a signal so the button's name follows it. */
  protected readonly typed = signal('');
  /** The value Accept saves. */
  protected readonly value = computed(() => this.typed().trim() || (this.suggested() ?? ''));
  protected readonly showError = signal(false);
  protected readonly limits = LIMITS;
  protected readonly checkIcon = IconName.Check;
  protected readonly refreshIcon = IconName.Refresh;
  protected readonly alertIcon = IconName.Alert;

  /** Keeps the button's name in step with the field; a minus sign is flagged as it's typed. */
  protected onInput(): void {
    this.typed.set(this.field.value);
    this.showError.set(this.field.hasError('negative'));
  }

  /** Puts a quick pick in the field. */
  protected usePick(value: string): void {
    this.field.setValue(value);
    this.onInput();
  }

  /** Accepts the value, or shows what is wrong. */
  protected submit(): void {
    if (this.field.invalid || this.value() === '') {
      this.showError.set(true);
      return;
    }
    this.accept.emit(this.value());
    this.field.reset();
    this.typed.set('');
  }
}
