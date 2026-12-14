import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LogoComponent } from '@shared/components/logo/logo.component';
import { ThemeToggleComponent } from '@shared/components/theme-toggle/theme-toggle.component';
import {
  CONTACT_EMAIL,
  COPYRIGHT_HOLDER,
  INACTIVE_MONTHS,
  OPERATOR_COUNTRY,
  PRIVACY_UPDATED,
} from '@shared/constants/legal.constants';

/**
 * The privacy policy: what is stored, why, with whom, for how long, and how to have it deleted.
 * Static, like the terms. It describes what the code does, so change both together (AIDLC 0013).
 */
@Component({
  selector: 'app-privacy-page',
  imports: [LogoComponent, ThemeToggleComponent],
  templateUrl: './privacy-page.component.html',
  styleUrl: './legal-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class PrivacyPageComponent {
  protected readonly updated = PRIVACY_UPDATED;
  protected readonly operator = COPYRIGHT_HOLDER;
  protected readonly country = OPERATOR_COUNTRY;
  protected readonly email = CONTACT_EMAIL;
  protected readonly mailLink = `mailto:${CONTACT_EMAIL}`;
  protected readonly inactiveMonths = INACTIVE_MONTHS;
}
