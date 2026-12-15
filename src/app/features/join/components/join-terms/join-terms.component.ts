import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { type FormControl } from '@angular/forms';
import { IconComponent } from '@shared/components/icon/icon.component';
import { TermsCheckComponent } from '@shared/components/terms-check/terms-check.component';
import { FocusInvalidDirective } from '@shared/directives/focus-invalid.directive';
import { IconName } from '@shared/enums/icon-name.enum';

/** The step before a room's link opens, for a browser that hasn't accepted the terms yet. */
@Component({
  selector: 'app-join-terms',
  imports: [IconComponent, TermsCheckComponent, FocusInvalidDirective],
  templateUrl: './join-terms.component.html',
  styleUrl: './join-terms.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JoinTermsComponent {
  /** The "accepted" control, owned by the view model. */
  public readonly control = input.required<FormControl<boolean>>();
  /** This browser accepted an older version: say the terms changed, not that this is a first visit. */
  public readonly updated = input(false);
  /** Asked to go on. */
  public readonly accept = output();

  protected readonly arrowIcon = IconName.ArrowRight;

  /** A single control has no form group, so the page submit is stopped here. */
  protected submit(event: Event): void {
    event.preventDefault();
    this.accept.emit();
  }
}
