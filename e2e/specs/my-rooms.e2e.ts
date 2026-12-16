import { expect, test } from '../fixtures/test';
import { downloadFrom } from '../pages/backup';
import { MyRoomsPage } from '../pages/my-rooms.page';
import { RoomPage } from '../pages/room.page';

/** My rooms on the Fake backend: the list lives in this browser's storage. */
test.describe('My rooms', () => {
  test('should land a returning guest on their rooms, and let them forget one', async ({
    landing,
    page,
    axe,
  }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    await new RoomPage(page).skipTour();

    // Coming back to the home page's address with a room saved opens My rooms instead.
    await landing.open();
    await expect(page).toHaveURL(/\/rooms$/);
    const myRooms = new MyRoomsPage(page);
    await expect(myRooms.heading).toHaveText('Welcome back, Alex');
    await expect(myRooms.notice).toBeVisible();
    await expect(myRooms.room('Sprint 42')).toContainText('Moderator');
    await expect(
      myRooms.room('Sprint 42').getByRole('link', { name: 'Open Sprint 42' }),
    ).toHaveAttribute('href', /^\/r\/sprint-42-/);
    expect((await axe().analyze()).violations).toEqual([]);

    // "New room" reaches the home page's form, with the name this browser last used.
    await myRooms.newRoomLink.click();
    await expect(landing.nameField).toHaveValue('Alex Kim');
    await page.getByRole('link', { name: 'My rooms' }).click();

    // Forget warns first: the moderator would delete the room for everyone.
    await myRooms.askToForget('Sprint 42');
    await expect(myRooms.forgetDialog).toContainText('Delete Sprint 42 for everyone?');
    expect((await axe().analyze()).violations).toEqual([]);
    // A quick click deletes nothing: the button asks to be held.
    await myRooms.holdButton.click();
    await expect(myRooms.forgetDialog).toBeVisible();
    await expect(myRooms.holdButton).toHaveAccessibleName('Hold until it fills');
    await myRooms.forgetDialog.getByRole('button', { name: 'Keep it' }).click();
    await expect(myRooms.room('Sprint 42')).toBeVisible();

    // The Fake backend forgot the guest on reload, like a browser that lost its sign-in: the page
    // must not claim the data is deleted.
    await myRooms.forget('Sprint 42');

    await expect(myRooms.emptyState).toBeVisible();
    await expect(page.getByText('its data was not deleted')).toBeVisible();
    expect((await axe().analyze()).violations).toEqual([]);
  });

  test('should delete the room for good when its moderator forgets it', async ({
    landing,
    page,
  }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    await new RoomPage(page).skipTour();
    // In-app links only (no reload): the Fake backend keeps rooms in memory.
    await page.getByRole('link', { name: 'PlanningPoker home' }).click();
    await page.getByRole('link', { name: 'My rooms' }).click();
    const myRooms = new MyRoomsPage(page);

    await myRooms.forget('Sprint 42');

    await expect(page.getByText('Room permanently deleted.')).toBeVisible();
    await expect(myRooms.emptyState).toBeVisible();
  });

  test('should save a room, then all rooms, as CSV files', async ({ landing, page }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    const room = new RoomPage(page);
    await room.skipTour();
    await room.addStory('PAY-214 =Save cards');
    await room.startVoting();
    await room.card('5').click();
    await room.acceptButton('5').click();

    const one = await downloadFrom(page, room.downloadCsvButton);

    expect(one.name).toMatch(/^planning-poker-sprint-42-\w+-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(one.content).toContain('"Room","Room code","Key","Story"');
    expect(one.content).toContain(`"PAY-214","'=Save cards","","Estimated","5","1","5"`);
    await expect(page.getByText(`Backup saved: ${one.name}`)).toBeVisible();

    // In-app links only (no reload): the Fake backend keeps rooms in memory.
    await page.getByRole('link', { name: 'PlanningPoker home' }).click();
    await page.getByRole('link', { name: 'My rooms' }).click();
    const all = await downloadFrom(page, new MyRoomsPage(page).backUpAllButton);

    // One room on the list: the file is named after it, as from the room.
    expect(all.name).toBe(one.name);
    expect(all.content).toBe(one.content);
  });

  test('should switch from one room to another without editing the address', async ({
    landing,
    page,
  }) => {
    // Playwright's clock: a guest may create one room every 30 seconds (ADR-0015).
    await page.clock.install();
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    const room = new RoomPage(page);
    await room.skipTour();
    const firstRoom = page.url();
    await page.clock.fastForward('00:30');

    // In-app links only (no reload): the Fake backend keeps rooms in memory.
    await room.pickFromMenu('My rooms');
    const myRooms = new MyRoomsPage(page);
    await myRooms.newRoomLink.click();
    // The remembered name shows once Angular has bound the form; typing sooner would be overwritten.
    await expect(landing.nameField).toHaveValue('Alex Kim');
    // The tour shows once per browser, so the second room opens without it.
    await landing.createRoom('Alex Kim', 'Sprint 43');
    await room.pickFromMenu('My rooms');
    await expect(myRooms.room('Sprint 43')).toBeVisible();
    await myRooms.room('Sprint 42').getByRole('link', { name: 'Open Sprint 42' }).click();

    await expect(page).toHaveURL(firstRoom);
    await expect(page.getByRole('banner')).toContainText('Sprint 42');
  });
});

test.describe('Room limits', () => {
  test('should ask a guest to wait before creating a second room straight away', async ({
    landing,
    page,
  }) => {
    await landing.open();
    await landing.createRoom('Alex Kim', 'Sprint 42');
    const room = new RoomPage(page);
    await room.skipTour();
    await room.pickFromMenu('My rooms');
    await new MyRoomsPage(page).newRoomLink.click();
    await expect(landing.nameField).toHaveValue('Alex Kim');

    await landing.roomNameField.fill('Sprint 43');
    // Every new room asks for the terms again (ADR-0018).
    await landing.termsBox.check();
    await landing.createButton.click();

    // The reason stays by the button, which now offers to try again.
    await expect(landing.createError).toContainText('Wait half a minute');
    await expect(landing.retryButton).toBeVisible();
    await expect(page).not.toHaveURL(/\/r\//);
  });
});
