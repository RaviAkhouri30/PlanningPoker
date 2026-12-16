import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './base.page';

/** My rooms: the rooms this browser has been in. */
export class MyRoomsPage extends BasePage {
  public readonly heading: Locator;
  public readonly newRoomLink: Locator;
  public readonly notice: Locator;
  public readonly emptyState: Locator;
  public readonly backUpAllButton: Locator;
  /** The "Forget …?" warning. */
  public readonly forgetDialog: Locator;
  /** The warning's "Hold to delete permanently" (or "… leave …") button. */
  public readonly holdButton: Locator;
  protected readonly path = '/rooms';

  public constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { level: 1 });
    // Exact: the "Start a new room" tile at the end of the list says it too.
    this.newRoomLink = page.getByRole('link', { name: 'New room', exact: true });
    this.notice = page.getByRole('complementary', { name: 'Your way back in' });
    this.emptyState = page.getByRole('heading', { name: 'No rooms yet' });
    this.backUpAllButton = page.getByRole('button', { name: 'Back up all as CSV' });
    this.forgetDialog = page.getByRole('alertdialog');
    // Every name it takes: "Hold to …", "Keep holding…" and, after a short press, "Hold until it fills".
    this.holdButton = this.forgetDialog.getByRole('button', { name: /^(Hold |Keep holding)/ });
  }

  /** The card of the room called `name`. */
  public room(name: string): Locator {
    return this.page
      .getByRole('listitem')
      .filter({ has: this.page.getByRole('heading', { name }) });
  }

  /** Picks Forget from the ⋮ menu of the room called `name`, which opens the warning. */
  public async askToForget(name: string): Promise<void> {
    await this.page.getByRole('button', { name: `Room actions: ${name}` }).click();
    await this.page
      .getByRole('menu', { name: `Room actions: ${name}` })
      .getByRole('menuitem', { name: 'Forget' })
      .click();
  }

  /** Forgets the room called `name`, through the warning: deletes it, or leaves it. */
  public async forget(name: string): Promise<void> {
    await this.askToForget(name);
    // A click is not enough: the button fires only once it has been held until it fills.
    await this.holdButton.hover();
    await this.page.mouse.down();
    await this.forgetDialog.waitFor({ state: 'hidden' });
    await this.page.mouse.up();
  }
}
