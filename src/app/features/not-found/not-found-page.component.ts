import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoComponent } from '@shared/components/logo/logo.component';
import { ThemeToggleComponent } from '@shared/components/theme-toggle/theme-toggle.component';

/**
 * Shown for an address the app doesn't know, instead of quietly showing the home page: the person
 * sees the link was wrong, and search engines aren't asked to index a copy of the home page. A
 * static page with no state, so it has no view model to provide (as the legal pages).
 */
@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, LogoComponent, ThemeToggleComponent],
  templateUrl: './not-found-page.component.html',
  styleUrl: './not-found-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class NotFoundPageComponent {}
