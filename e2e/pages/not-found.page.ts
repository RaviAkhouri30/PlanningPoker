import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './base.page';

/** What an address the app doesn't know shows. */
export class NotFoundPage extends BasePage {
  public readonly heading: Locator;
  public readonly homeLink: Locator;
  protected readonly path = '/this-page-does-not-exist';

  public constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { level: 1, name: 'Page not found' });
    this.homeLink = page.getByRole('link', { name: 'Go to the home page' });
  }
}
