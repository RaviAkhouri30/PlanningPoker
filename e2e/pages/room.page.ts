import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './base.page';

/** The planning room: stories, the table, the deck, results and the invite dialog. */
export class RoomPage extends BasePage {
  public readonly storyTitle: Locator;
  public readonly storyDialog: Locator;
  public readonly newStoryField: Locator;
  public readonly addStoryButton: Locator;
  public readonly addAnotherButton: Locator;
  public readonly closeStoryDialogButton: Locator;
  public readonly storiesTable: Locator;
  public readonly headerAddStoryButton: Locator;
  public readonly tableAddStoryButton: Locator;
  public readonly deckDisclosure: Locator;
  public readonly tour: Locator;
  public readonly tourButton: Locator;
  public readonly revealButton: Locator;
  public readonly results: Locator;
  public readonly inviteButton: Locator;
  public readonly myRoomsLink: Locator;
  public readonly inviteDialog: Locator;
  public readonly votingSwitch: Locator;
  public readonly downloadCsvButton: Locator;
  public readonly timer: Locator;
  public readonly toast: Locator;
  public readonly resetTimerButton: Locator;
  public readonly longerButton: Locator;
  public readonly shorterButton: Locator;
  public readonly countdownValue: Locator;
  public readonly lockSwitch: Locator;
  public readonly autoStartSwitch: Locator;
  public readonly startVotingButton: Locator;
  public readonly stopVotingButton: Locator;
  public readonly editDialog: Locator;
  public readonly deleteDialog: Locator;
  public readonly customEstimateField: Locator;
  public readonly setEstimateButton: Locator;
  protected readonly path: string;

  /** @param roomPath The room's path, e.g. `/r/sprint-42-x7k2ab`. */
  public constructor(page: Page, roomPath = '/') {
    super(page);
    this.path = roomPath;
    this.storyTitle = page.locator('#story-title');
    this.storyDialog = page.getByRole('dialog', { name: 'Add a story' });
    this.newStoryField = this.storyDialog.getByLabel('Story', { exact: true });
    // Scoped: the header has an "Add story" button too, which opens this dialog.
    this.addStoryButton = this.storyDialog.getByRole('button', { name: 'Add story' });
    this.addAnotherButton = this.storyDialog.getByRole('button', { name: 'Add another' });
    // The red button in the actions row; the corner "×" is labelled "Close" too.
    this.closeStoryDialogButton = this.storyDialog
      .getByRole('button', { name: 'Close', exact: true })
      .last();
    this.storiesTable = page.getByRole('region', { name: /^Stories/ });
    this.headerAddStoryButton = page.getByRole('banner').getByRole('button', { name: 'Add story' });
    this.tableAddStoryButton = page.getByRole('button', { name: 'Add a story' });
    this.deckDisclosure = page.getByText('Card deck');
    this.tour = page.getByRole('dialog', { name: /./ }).filter({ hasText: /Step \d+ of \d+/ });
    this.tourButton = page.getByRole('button', { name: 'Take the room tour' });
    this.revealButton = page.getByRole('button', { name: 'Reveal cards' });
    this.results = page.getByRole('region', { name: 'Results' });
    this.inviteButton = page.getByRole('banner').getByRole('button', { name: /Invite/ });
    this.inviteDialog = page.getByRole('dialog', { name: 'Invite your team' });
    this.myRoomsLink = page.getByRole('banner').getByRole('link', { name: 'My rooms' });
    this.votingSwitch = page.getByRole('switch', { name: 'I vote too' });
    this.downloadCsvButton = page.getByRole('button', { name: 'Download the stories as CSV' });
    this.timer = page.getByRole('timer', { name: 'Time left' });
    this.toast = page.locator('.toast-region');
    this.resetTimerButton = page.getByRole('button', { name: 'Reset timer' });
    this.longerButton = page.getByRole('button', { name: '30 seconds longer' });
    this.shorterButton = page.getByRole('button', { name: '30 seconds shorter' });
    this.countdownValue = page.getByRole('group', { name: 'Countdown' });
    this.lockSwitch = page.getByRole('switch', { name: 'Lock voting at time up' });
    this.autoStartSwitch = page.getByRole('switch', { name: 'Auto-start next story' });
    this.startVotingButton = page.getByRole('button', { name: 'Start voting' });
    this.stopVotingButton = page.getByRole('button', { name: 'Stop voting' });
    this.editDialog = page.getByRole('dialog', { name: 'Edit story' });
    this.deleteDialog = page.getByRole('alertdialog', { name: /^Delete / });
    this.customEstimateField = this.results.getByLabel('Or settle on another value');
    this.setEstimateButton = this.results.getByRole('button', { name: 'Set estimate' });
  }

  /** Closes the guided tour, which opens for the moderator on the first visit. */
  public async skipTour(): Promise<void> {
    await this.tour.getByRole('button', { name: 'Skip tour' }).click();
    await this.tour.waitFor({ state: 'hidden' });
  }

  /** Adds a story through the header's "Add story" dialog, e.g. `PAY-214 Save cards`. */
  public async addStory(text: string): Promise<void> {
    await this.headerAddStoryButton.click();
    await this.newStoryField.fill(text);
    await this.addStoryButton.click();
    await this.storyDialog.waitFor({ state: 'hidden' });
  }

  /** "Start voting" on the story up next, and waits for the round to open. */
  public async startVoting(): Promise<void> {
    await this.startVotingButton.click();
    await this.stopVotingButton.waitFor();
  }

  /** The stories table's row for the story titled `title`. */
  public storyRow(title: string): Locator {
    // A string name matches part of the row's text: the key, status and estimate are in it too.
    // The story's status menu is a row of its own (a group of buttons), so it is left out.
    return this.storiesTable
      .getByRole('row', { name: title })
      .filter({ hasNot: this.page.getByRole('group') });
  }

  /** Sets a story's status from its ⋮ menu. */
  public async setStatus(title: string, status: string): Promise<void> {
    await this.storiesTable.getByRole('button', { name: `Change status: ${title}` }).click();
    await this.storiesTable
      .getByRole('group', { name: `Status of ${title}` })
      .getByRole('button', { name: status, exact: true })
      .click();
  }

  /** The button that plays `card`. */
  public card(card: string): Locator {
    return this.page.getByRole('button', { name: `Vote ${card}`, exact: true });
  }

  /** The moderator's button that settles the estimate on `card`. */
  public acceptButton(card: string): Locator {
    return this.results.getByRole('button', { name: `Accept ${card}`, exact: true });
  }

  /** Opens the invite dialog and returns the link it shows. */
  public async inviteLink(): Promise<string> {
    await this.inviteButton.click();
    return (await this.inviteDialog.locator('.link__text').textContent())?.trim() ?? '';
  }
}
