import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * The planning room: the header and its menu, the round bar with the moderator's tools, the table
 * whose mat shows the round or your cards (with a pager between them), the rail of stories and
 * people, the settings sheet and the dialogs.
 */
export class RoomPage extends BasePage {
  public readonly storyTitle: Locator;
  public readonly storyDialog: Locator;
  public readonly newStoryField: Locator;
  public readonly addStoryButton: Locator;
  public readonly addAnotherButton: Locator;
  public readonly closeStoryDialogButton: Locator;
  public readonly rail: Locator;
  public readonly railAddStoryButton: Locator;
  public readonly tableAddStoryButton: Locator;
  public readonly moreButton: Locator;
  public readonly settingsButton: Locator;
  public readonly settings: Locator;
  public readonly tour: Locator;
  public readonly revealButton: Locator;
  public readonly results: Locator;
  public readonly inviteButton: Locator;
  public readonly inviteChair: Locator;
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
  public readonly changeAfterFlipSwitch: Locator;
  public readonly autoRevealSwitch: Locator;
  public readonly matPager: Locator;
  public readonly startVotingButton: Locator;
  public readonly stopVotingButton: Locator;
  public readonly editDialog: Locator;
  public readonly deleteDialog: Locator;
  public readonly otherValueField: Locator;
  public readonly settleAcceptButton: Locator;
  protected readonly path: string;

  /** @param roomPath The room's path, e.g. `/r/sprint-42-x7k2ab`. */
  public constructor(page: Page, roomPath = '/') {
    super(page);
    this.path = roomPath;
    this.storyTitle = page.locator('#story-title');
    this.storyDialog = page.getByRole('dialog', { name: 'Add a story' });
    this.newStoryField = this.storyDialog.getByLabel('Story', { exact: true });
    // Scoped: the rail and the header's menu have an "Add story" too, which open this dialog.
    this.addStoryButton = this.storyDialog.getByRole('button', { name: 'Add story' });
    this.addAnotherButton = this.storyDialog.getByRole('button', { name: 'Add another' });
    // The red button in the actions row; the corner "×" is labelled "Close" too.
    this.closeStoryDialogButton = this.storyDialog
      .getByRole('button', { name: 'Close', exact: true })
      .last();
    this.rail = page.getByRole('complementary', { name: 'Stories and people' });
    this.railAddStoryButton = this.rail.getByRole('button', { name: 'Add story', exact: true });
    this.tableAddStoryButton = page.getByRole('button', { name: 'Add a story' });
    this.moreButton = page.getByRole('banner').getByRole('button', { name: 'More' });
    this.settingsButton = page.getByRole('banner').getByRole('button', { name: 'Room settings' });
    this.settings = page.getByRole('dialog', { name: 'Room settings' });
    this.tour = page.getByRole('dialog', { name: /./ }).filter({ hasText: /Step \d+ of \d+/ });
    this.revealButton = page.getByRole('button', { name: 'Reveal cards' });
    this.results = page.getByRole('region', { name: 'Results' });
    this.inviteButton = page.getByRole('banner').getByRole('button', { name: /Invite/ });
    this.inviteChair = page.getByRole('button', { name: 'Invite a teammate' }).first();
    this.inviteDialog = page.getByRole('dialog', { name: 'Invite your team' });
    this.votingSwitch = this.settings.getByRole('switch', { name: 'I vote too' });
    this.downloadCsvButton = page.getByRole('button', { name: 'Download the stories as CSV' });
    this.timer = page.getByRole('timer', { name: 'Time left' });
    this.toast = page.locator('.toast-region');
    this.resetTimerButton = page.getByRole('button', { name: 'Reset timer' });
    this.longerButton = this.settings.getByRole('button', { name: '30 seconds longer' });
    this.shorterButton = this.settings.getByRole('button', { name: '30 seconds shorter' });
    this.countdownValue = this.settings.getByRole('group', { name: 'Time per round' });
    this.lockSwitch = this.settings.getByRole('switch', { name: 'Lock voting at time up' });
    this.autoStartSwitch = this.settings.getByRole('switch', {
      name: 'Start the next story by itself',
    });
    this.changeAfterFlipSwitch = this.settings.getByRole('switch', {
      name: 'Allow changing votes after the flip',
    });
    this.autoRevealSwitch = this.settings.getByRole('switch', {
      name: 'Flip when everyone has voted',
    });
    this.matPager = page.getByRole('tablist', { name: 'On the table' });
    this.startVotingButton = page.getByRole('button', { name: 'Start voting' });
    this.stopVotingButton = page.getByRole('button', { name: 'Stop voting' });
    this.editDialog = page.getByRole('dialog', { name: 'Edit story' });
    this.deleteDialog = page.getByRole('alertdialog', { name: /^Delete / });
    this.otherValueField = this.results.getByLabel('Other value');
    this.settleAcceptButton = this.results.getByRole('button', { name: /^Accept/ });
  }

  /** Closes the guided tour, which opens for the moderator on the first visit. */
  public async skipTour(): Promise<void> {
    await this.tour.getByRole('button', { name: 'Skip tour' }).click();
    await this.tour.waitFor({ state: 'hidden' });
  }

  /** Adds a story through the rail's "Add story" dialog, e.g. `PAY-214 Save cards`. */
  public async addStory(text: string): Promise<void> {
    await this.railAddStoryButton.click();
    await this.newStoryField.fill(text);
    await this.addStoryButton.click();
    await this.storyDialog.waitFor({ state: 'hidden' });
  }

  /** Picks `item` (e.g. "My rooms", "Take the tour") from the header's ⋯ menu. */
  public async pickFromMenu(item: string): Promise<void> {
    await this.moreButton.click();
    await this.page
      .getByRole('menu', { name: 'More' })
      .getByRole('menuitem', { name: item })
      .click();
  }

  /** Opens the Room settings sheet. */
  public async openSettings(): Promise<void> {
    await this.settingsButton.click();
    await this.settings.waitFor();
  }

  /** Closes the Room settings sheet. */
  public async closeSettings(): Promise<void> {
    await this.settings.getByRole('button', { name: 'Close' }).click();
    await this.settings.waitFor({ state: 'hidden' });
  }

  /** "Start voting" on the story up next, and waits for the round to open. */
  public async startVoting(): Promise<void> {
    await this.startVotingButton.click();
    await this.stopVotingButton.waitFor();
  }

  /** Shows the rail's stories filtered by `filter`: "To do", "Done" or "All". */
  public async showStories(filter: string): Promise<void> {
    // A plain name matches part of the tab's: "Done" finds "Done 2" (the count follows).
    await this.rail.getByRole('tab', { name: filter }).click();
  }

  /** The rail's row for the story titled `title`. */
  public storyRow(title: string): Locator {
    return this.rail.getByRole('listitem').filter({ hasText: title });
  }

  /** Picks `item` (e.g. "Edit story", "Blocked") from a story's ⋮ menu. */
  public async storyAction(title: string, item: string): Promise<void> {
    await this.rail.getByRole('button', { name: `Story actions: ${title}` }).click();
    const menu = this.page.getByRole('menu', { name: `Story actions: ${title}` });
    // Actions are menu items; the statuses are a group of radio items.
    await menu
      .getByRole('menuitem', { name: item, exact: true })
      .or(menu.getByRole('menuitemradio', { name: item, exact: true }))
      .click();
  }

  /** The mat's tab for `name`: "Round", "Results" or "Your cards". */
  public matTab(name: string): Locator {
    return this.matPager.getByRole('tab', { name, exact: true });
  }

  /** Shows your cards on the mat, which moves to the round once you have voted. */
  public async showCards(): Promise<void> {
    await this.matTab('Your cards').click();
    await this.page.getByRole('tabpanel', { name: 'Your cards' }).waitFor();
  }

  /** The button that plays `card` (on the mat while your cards are shown). */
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
