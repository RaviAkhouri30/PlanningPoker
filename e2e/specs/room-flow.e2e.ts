import { expect, test } from '../fixtures/test';
import { MyRoomsPage } from '../pages/my-rooms.page';
import { RoomPage } from '../pages/room.page';

/** The first slice on the Fake backend, in one browser: create, add a story, vote, flip, settle. */
test.describe('Room flow', () => {
  test('should have no accessibility violations on the landing page', async ({ landing, axe }) => {
    await landing.open();

    await expect(landing.heading).toBeVisible();
    expect((await axe().analyze()).violations).toEqual([]);
  });

  test('should create a room, vote, reveal and settle a story', async ({ landing, page, axe }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    const room = new RoomPage(page);
    await room.skipTour();

    await room.addStory('PAY-214 Save cards for later');
    await expect(room.storyTitle).toHaveText('Save cards for later');
    // Adding a story never starts a vote: the moderator does, and the cards come out with it.
    await expect(room.card('5')).toHaveCount(0);
    await room.startVoting();
    expect((await axe().analyze()).violations).toEqual([]);

    // Auto-reveal is on by default: the cards flip once everyone has voted.
    await room.card('5').click();
    await expect(room.results).toBeVisible();
    await expect(room.results).toContainText('Everyone agrees on 5');

    await room.acceptButton('5').click();
    await expect(room.results).toBeHidden();
    await expect(page.getByText('Every story has an estimate')).toBeVisible();
  });

  test('should settle on an estimate the moderator types after the discussion', async ({
    landing,
    page,
    axe,
  }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    const room = new RoomPage(page);
    await room.skipTour();
    await room.addStory('PAY-214 Save cards for later');
    await room.startVoting();
    // "?" is no number: there's no median to accept, so the moderator has to type a value.
    await room.card('?').click();
    await expect(room.results).toBeVisible();
    expect((await axe().analyze()).violations).toEqual([]);

    await room.settleAcceptButton.click();
    await expect(room.results.getByText('up to 8 characters')).toBeVisible();
    // No negative estimates: the field refuses one, as firestore.rules does.
    await room.otherValueField.fill('-1');
    await room.otherValueField.press('Enter');
    await expect(room.results.getByText('0 or more')).toBeVisible();
    await room.otherValueField.fill('6');
    await expect(room.acceptButton('6')).toBeVisible();
    await room.otherValueField.press('Enter');

    await expect(room.results).toBeHidden();
    await room.showStories('Done');
    await expect(room.storyRow('Save cards')).toContainText('Estimate 6');
  });

  test('should add stories through the dialog from the table, the rail and the menu', async ({
    landing,
    page,
    axe,
  }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    const room = new RoomPage(page);
    await room.skipTour();

    await room.tableAddStoryButton.click();
    await expect(room.newStoryField).toBeFocused();
    await page.keyboard.type('PAY-214 Save cards for later');
    await room.addAnotherButton.click();
    await expect(room.newStoryField).toBeFocused();
    await page.keyboard.type('PAY-215 Refunds');
    await room.addAnotherButton.click();
    const added = room.storyDialog
      .getByRole('list', { name: 'Stories added' })
      .getByRole('listitem');
    await expect(added).toHaveText(['PAY-214 Save cards for later', 'PAY-215 Refunds']);
    await expect(room.storyDialog.getByRole('status')).toContainText('2 stories added');
    expect((await axe().analyze()).violations).toEqual([]);
    await room.closeStoryDialogButton.click();
    await expect(room.storyDialog).toBeHidden();
    await expect(room.storyTitle).toHaveText('Save cards for later');

    // The rail beside the table: the moderator picks the next story there.
    await expect(room.rail.getByRole('listitem')).toHaveCount(2);
    await room.rail.getByRole('button', { name: 'Vote: Refunds' }).click();
    await expect(room.storyTitle).toHaveText('Refunds');
    await expect(room.storyRow('Refunds')).toContainText('Voting');

    await room.railAddStoryButton.click();
    await expect(room.newStoryField).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(room.storyDialog).toBeHidden();
    await room.pickFromMenu('Add story');
    await expect(room.newStoryField).toBeFocused();
    await page.keyboard.press('Escape');

    // The deck and the other room settings live in a side sheet.
    await room.openSettings();
    await expect(room.settings.getByRole('button', { name: /T-shirt/ })).toBeVisible();
    expect((await axe().analyze()).violations).toEqual([]);
    await room.closeSettings();
  });

  test('should walk the moderator through the room once, and replay on request', async ({
    landing,
    page,
    axe,
  }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    const room = new RoomPage(page);

    await expect(room.tour).toContainText('Step 1 of 10');
    expect((await axe().analyze()).violations).toEqual([]);
    // The arrow keys turn the page too.
    await page.keyboard.press('ArrowRight');
    await expect(room.tour).toContainText('Step 2 of 10');
    await page.keyboard.press('ArrowLeft');
    await expect(room.tour).toContainText('Step 1 of 10');
    for (let step = 1; step < 10; step += 1) {
      await room.tour.getByRole('button', { name: 'Next' }).click();
    }
    await expect(room.tour).toContainText('Step 10 of 10');
    await room.tour.getByRole('button', { name: 'Done' }).click();
    await expect(room.tour).toBeHidden();
    // Opened by itself, it hands focus to the menu the tour replays from, so keyboard users
    // aren't lost.
    await expect(room.moreButton).toBeFocused();

    // Shown once per browser: a second room doesn't bring it back, the tour button does. Coming
    // back to the home page with a room saved opens My rooms, whose "New room" leads to the form.
    await landing.open();
    await new MyRoomsPage(page).newRoomLink.click();
    await landing.createRoom('Alex Kim', 'Sprint 43');
    await expect(page.getByText('No story yet')).toBeVisible();
    await expect(room.tour).toBeHidden();
    await room.pickFromMenu('Take the tour');
    await expect(room.tour).toContainText('Step 1 of 10');
    await page.keyboard.press('Escape');
    await expect(room.tour).toBeHidden();
    await expect(room.moreButton).toBeFocused();
  });

  test('should show the room link in the invite dialog', async ({ landing, page }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    const room = new RoomPage(page);
    await room.skipTour();
    const path = new URL(page.url()).pathname;

    expect(await room.inviteLink()).toContain(path);
    await page.keyboard.press('Escape');
    await expect(room.inviteDialog).toBeHidden();
  });

  test('should seat the organiser with the animal they picked', async ({ landing, page }) => {
    await landing.open();

    await landing.pickAvatar('Owl');
    await landing.createRoom('Alex Kim', 'Sprint 42');

    // Your own seat is named for you, "(you)" included.
    await expect(new RoomPage(page).avatarOf('Alex Kim (you)')).toHaveAttribute(
      'data-animal',
      'owl',
    );
  });

  test('should let the organiser facilitate without voting, then join the vote', async ({
    landing,
    page,
  }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42', true);
    const room = new RoomPage(page);
    await room.skipTour();
    await room.addStory('PAY-214 Save cards for later');

    // A facilitator has no cards, only the round tools beside the story.
    await expect(room.resetTimerButton).toBeVisible();
    await expect(room.card('5')).toHaveCount(0);
    // Alone at the table, the facilitator is pointed to the invite, not to a vote count of 0 / 0.
    await expect(page.getByText('Your table is ready')).toBeVisible();
    await room.inviteChair.click();
    await expect(room.inviteDialog).toBeVisible();
    await page.keyboard.press('Escape');

    // "I vote too" lives in the room settings.
    await room.openSettings();
    await expect(room.votingSwitch).toHaveAttribute('aria-checked', 'false');
    await room.votingSwitch.click();
    await room.closeSettings();

    // Now a player: the table is no longer empty, and the round opens on the cards.
    await room.startVoting();
    await expect(room.card('5')).toBeEnabled();
    await expect(room.matPager).toBeVisible();
  });
});
