import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './base.page';

/** The landing page: the hero form that creates a room or joins one by code. */
export class LandingPage extends BasePage {
  public readonly heading: Locator;
  public readonly nameField: Locator;
  public readonly roomNameField: Locator;
  public readonly createButton: Locator;
  public readonly facilitateBox: Locator;
  /** The hero's "I accept the terms" box, unticked for every new room. */
  public readonly termsBox: Locator;
  /** The toast region: a missed terms box is announced there too. */
  public readonly toast: Locator;
  /** Why the last try to create a room failed, shown by the hero's button. */
  public readonly createError: Locator;
  /** The hero's button after a failed try. */
  public readonly retryButton: Locator;
  /** The "Watch" section with the tour and the Short. */
  public readonly watchSection: Locator;
  /** The tour's play button (only our poster until pressed). */
  public readonly playTour: Locator;
  /** The "Got a code?" field, its button and its error. */
  public readonly codeField: Locator;
  public readonly joinButton: Locator;
  public readonly codeError: Locator;
  protected readonly path = '/';

  public constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { level: 1 });
    // The closing call to action repeats the name field; the hero form comes first.
    this.nameField = page.getByLabel('Display name').first();
    this.roomNameField = page.getByLabel(/Room name/);
    this.createButton = page.getByRole('button', { name: /Create (my )?room/ }).first();
    this.facilitateBox = page.getByRole('checkbox', { name: /facilitating/ });
    this.termsBox = page.getByRole('checkbox', { name: /accept the Terms/ }).first();
    this.toast = page.locator('.toast-region');
    this.createError = page.locator('#start').getByRole('alert');
    this.retryButton = page.locator('#start').getByRole('button', { name: 'Try again' });
    this.watchSection = page.locator('#watch');
    this.playTour = page.getByRole('button', { name: /^Watch the tour/ });
    this.codeField = page.getByLabel('Got a code?');
    this.joinButton = page.getByRole('button', { name: 'Join room' });
    this.codeError = page.locator('#hero-code-error');
  }

  /** Creates a room as `name` and waits for the room page; `facilitate` skips voting. */
  public async createRoom(name: string, roomName: string, facilitate = false): Promise<void> {
    await this.nameField.fill(name);
    await this.roomNameField.fill(roomName);
    await this.facilitateBox.setChecked(facilitate);
    await this.termsBox.check();
    await this.createButton.click();
    await this.page.waitForURL(/\/r\/[^/]+$/);
    await this.settle();
  }
}
