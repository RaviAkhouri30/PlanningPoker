import { ThemeToggleComponent } from '@shared/components/theme-toggle/theme-toggle.component';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoComponent } from '@shared/components/logo/logo.component';
import {
  COPYRIGHT_HOLDER,
  COPYRIGHT_NOTICE,
  INACTIVE_MONTHS,
  TERMS_UPDATED,
} from '@shared/constants/legal.constants';
import { PRIVACY_COMMANDS } from '@shared/constants/routes.constants';
import { LegalTocComponent } from './components/legal-toc/legal-toc.component';
import { TERMS_SECTIONS } from './models/legal-sections.constants';

/**
 * The terms of use: copyright, guest use without an account, where room data lives. A static
 * page with no state, so it has no view model to provide (decision log, AIDLC 0003).
 */
@Component({
  selector: 'app-terms-page',
  imports: [LegalTocComponent, RouterLink, LogoComponent, ThemeToggleComponent],
  templateUrl: './terms-page.component.html',
  styleUrl: './legal-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class TermsPageComponent {
  protected readonly holder = COPYRIGHT_HOLDER;
  protected readonly notice = COPYRIGHT_NOTICE;
  protected readonly sections = TERMS_SECTIONS;
  protected readonly updated = TERMS_UPDATED;
  protected readonly inactiveMonths = INACTIVE_MONTHS;
  protected readonly privacyLink = PRIVACY_COMMANDS;
}
