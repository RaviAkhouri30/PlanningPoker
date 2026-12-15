import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@shared/components/icon/icon.component';
import { PRIVACY_COMMANDS, TERMS_COMMANDS } from '@shared/constants/routes.constants';
import { IconName } from '@shared/enums/icon-name.enum';

/** The box that accepts the terms and the privacy policy, never ticked in advance. */
@Component({
  selector: 'app-terms-check',
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  host: { '[class.is-invalid]': 'showError()' },
  templateUrl: './terms-check.component.html',
  styleUrl: './terms-check.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TermsCheckComponent {
  /** The form's "accepted" control. */
  public readonly control = input.required<FormControl<boolean>>();
  /** The box's id; its error's id starts with it. */
  public readonly idPrefix = input.required<string>();
  /** The person went on without ticking the box. */
  public readonly showError = input(false);

  protected readonly termsLink = TERMS_COMMANDS;
  protected readonly privacyLink = PRIVACY_COMMANDS;
  protected readonly alertIcon = IconName.Alert;
}
