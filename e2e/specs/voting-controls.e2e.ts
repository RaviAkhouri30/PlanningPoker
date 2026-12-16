import { expect, test } from '../fixtures/test';
import { RoomPage } from '../pages/room.page';

/**
 * The moderator runs the session on the Fake backend: stories wait until "Start voting", "Stop
 * voting" cancels a round, each story can be edited, deleted or given a status by hand, and
 * auto-start (off by default) moves on to the next story once one is settled, and changing votes
 * after the flip (off by default) keeps the cards open until the estimate is settled.
 */
test.describe('Voting controls', () => {
  test.beforeEach(async ({ landing, page }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    const room = new RoomPage(page);
    await room.skipTour();
    await room.railAddStoryButton.click();
    for (const story of ['PAY-214 Save cards', 'PAY-215 Refunds', 'PAY-216 Receipts']) {
      await room.newStoryField.fill(story);
      await room.addAnotherButton.click();
    }
    await room.closeStoryDialogButton.click();
  });

  test('should wait for Start voting, and stop a round without revealing it', async ({
    page,
    axe,
  }) => {
    const room = new RoomPage(page);

    // Three stories in, and nothing has started.
    await expect(page.getByText('Ready to vote')).toBeVisible();
    await expect(room.storyTitle).toHaveText('Save cards');
    await expect(room.card('5')).toBeDisabled();
    await expect(room.storyRow('Save cards')).toContainText('To estimate');
    expect((await axe().analyze()).violations).toEqual([]);

    await room.startVoting();
    await expect(room.storyRow('Save cards')).toContainText('Voting');
    await expect(room.card('5')).toBeEnabled();

    await room.stopVotingButton.click();
    await expect(room.toast).toContainText('Voting stopped');
    await expect(room.startVotingButton).toBeVisible();
    await expect(room.card('5')).toBeDisabled();
    await expect(room.storyRow('Save cards')).toContainText('To estimate');
  });

  test('should edit a story, set a status by hand and delete one after asking', async ({
    page,
    axe,
  }) => {
    const room = new RoomPage(page);

    await room.storyAction('Save cards', 'Edit story');
    await expect(room.editDialog).toBeVisible();
    expect((await axe().analyze()).violations).toEqual([]);
    await room.editDialog.getByLabel('Story', { exact: true }).fill('Save cards for later');
    await room.editDialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(room.editDialog).toBeHidden();
    await expect(room.storyTitle).toHaveText('Save cards for later');

    await room.rail.getByRole('button', { name: 'Story actions: Refunds' }).click();
    await expect(page.getByRole('menu', { name: 'Story actions: Refunds' })).toBeVisible();
    expect((await axe().analyze()).violations).toEqual([]);
    await page.keyboard.press('Escape');
    await room.storyAction('Refunds', 'Blocked');
    await expect(room.storyRow('Refunds')).toContainText('Blocked');

    await room.storyAction('Receipts', 'Delete story');
    await expect(room.deleteDialog).toContainText("can't be undone");
    expect((await axe().analyze()).violations).toEqual([]);
    await room.deleteDialog.getByRole('button', { name: 'Keep it' }).click();
    await expect(room.storyRow('Receipts')).toBeVisible();
    await room.storyAction('Receipts', 'Delete story');
    await room.deleteDialog.getByRole('button', { name: 'Delete story' }).click();

    await expect(room.toast).toContainText('Story deleted: Receipts');
    await expect(room.storyRow('Receipts')).toHaveCount(0);
  });

  test('should start the next story by itself only when auto-start is on', async ({ page }) => {
    const room = new RoomPage(page);
    await room.openSettings();
    await expect(room.autoStartSwitch).toHaveAttribute('aria-checked', 'false');
    await room.closeSettings();
    await room.storyAction('Refunds', 'Needs info');

    // Off: accepting clears the table.
    await room.startVoting();
    await room.card('5').click();
    await room.acceptButton('5').click();
    await expect(room.startVotingButton).toBeVisible();
    await expect(room.storyTitle).toHaveText('Receipts');

    // On: accepting moves straight on to the next story to estimate.
    await room.openSettings();
    await room.autoStartSwitch.click();
    await expect(room.autoStartSwitch).toHaveAttribute('aria-checked', 'true');
    await room.closeSettings();
    await room.startVoting();
    await room.card('3').click();
    await room.acceptButton('3').click();
    await expect(page.getByText('Every story has an estimate')).toBeVisible();
    await room.showStories('Done');
    await expect(room.storyRow('Receipts')).toContainText('Estimated');
  });

  test('should let cards change after the flip only when allowed, until the estimate is settled', async ({
    page,
    axe,
  }) => {
    const room = new RoomPage(page);
    await room.startVoting();
    await room.card('5').click();
    await room.revealButton.click();

    // Off: the cards lock at the flip.
    await expect(page.getByText('Cards are locked until the next round.')).toBeVisible();
    await expect(room.card('8')).toBeDisabled();

    await room.openSettings();
    await expect(room.changeAfterFlipSwitch).toHaveAttribute('aria-checked', 'false');
    await room.changeAfterFlipSwitch.click();
    await expect(room.changeAfterFlipSwitch).toHaveAttribute('aria-checked', 'true');
    await room.closeSettings();

    // On: a change of mind until the moderator settles.
    await expect(page.getByText('Changed your mind?')).toBeVisible();
    expect((await axe().analyze()).violations).toEqual([]);
    await room.card('8').click();
    await expect(room.acceptButton('8')).toBeVisible();

    await room.acceptButton('8').click();
    await expect(room.storyTitle).toHaveText('Refunds');
    await expect(room.card('8')).toBeDisabled();
  });
});
